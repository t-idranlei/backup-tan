"""Turn the extracted BASA pages into structured benefit records.

The PDF is a set of benefit tables, one block per plan, and most plans repeat word for word
across affiliate codes (PB, RMC, OMM, EVG, RCI, ARG, CO). So instead of cutting text every
N characters, each table row becomes one record that knows its plan, section and page, and
identical records from different plans are merged into one "group" that lists every plan
and page it applies to. Groups are what get searched.
"""
import re
from collections import OrderedDict
from dataclasses import dataclass, field

TABLE_HEADERS = {"HEALTHCARE PROVISIONS COVERAGE / LIMIT", "PLAN SUMMARY"}
ITEM_NO = re.compile(r"^\d+(\.\d+)*[A-Za-z]?\.?$")
EXCLUSION_NO = re.compile(r"^\d+[A-Za-z]?$")          # exclusions are numbered 1, 2 … 32A, 36
NUMBERED_HEADING = re.compile(r"^\d{1,2}\.\s+[A-Z][A-Z0-9 /()&,.'-]+$")
EXCLUSIONS = "Exclusions and Limitations"
SUB_ITEM = re.compile(r"^(\d{1,2})\.\d")
# Affiliate codes and per-plan dates that make otherwise identical plans look different.
AFFILIATE = re.compile(r"\b(PB|RMC|OMM|EVG|RCI|ARG|CO)\b\s*-\s*")
EFFECTIVE = re.compile(r"\(EFFECTIVE[^)]*\)?", re.I)


def clean(cell) -> str:
    return re.sub(r"\s+", " ", str(cell or "")).strip()


def squash(s: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", s.upper())


def plan_family(plan: str) -> str:
    """'Platinum - PB - EXECUTIVES (EFFECTIVE JANUARY 1, 2023)' -> 'Platinum - EXECUTIVES'."""
    s = EFFECTIVE.sub("", AFFILIATE.sub("", plan))
    return re.sub(r"\s+", " ", s).strip(" -")


@dataclass
class Record:
    plan: str
    section: str
    item: str
    description: str
    limit: str
    page: int

    def content_key(self) -> tuple:
        return (self.section, self.item, squash(self.description), squash(self.limit))


@dataclass
class Group:
    section: str
    item: str
    description: str
    limit: str
    account: str = ""
    plans: list = field(default_factory=list)   # in document order, unique
    pages: list = field(default_factory=list)   # in document order, unique

    @property
    def families(self) -> list:
        return list(OrderedDict.fromkeys(plan_family(p) for p in self.plans))

    def heading(self) -> str:
        item = f"{self.item} " if self.item else ""
        return f"{self.section} › {item}{self.description}".strip(" ›")

    def body(self) -> str:
        return f"{self.heading()} — {self.limit}" if self.limit else self.heading()

    def search_text(self) -> str:
        """What keyword search sees: account, content, and every full plan name it applies to."""
        return f"{self.account}\n{self.body()}\nPlans: {'; '.join(self.plans)}"

    def embed_text(self) -> str:
        """What the embedding sees: account, content, and the short plan families."""
        return f"{self.account}: {self.body()}\nApplies to: {'; '.join(self.families[:20])}"


class _Parser:
    def __init__(self):
        self.plan = "Account (all plans)"
        self.section = "Account details"
        self.pending_benefit_type = None
        self.page_headings = {}
        self.records: list[Record] = []

    def is_plan_label(self, cell: str) -> bool:
        # First-column cells repeat the plan name, often cut off ("EXECUTIVE\nS (ECU OP)", "2024)").
        s = squash(cell)
        return len(s) >= 2 and s in squash(self.plan)

    def is_heading(self, text: str) -> bool:
        if not any(ch.isalpha() for ch in text):
            return False
        if text.lower() == EXCLUSIONS.lower() or NUMBERED_HEADING.match(text):
            return True
        # Short labels outside the plan summary ("Account Details", "Procedures"); long text is a note.
        return self.section != "Plan summary" and len(text) <= 50 and not text.endswith((".", ":"))

    def add(self, item, description, limit, page):
        self.records.append(Record(self.plan, self.section, item, description, limit, page))

    def row(self, raw, page):
        cells = [clean(c) for c in raw]
        if not any(cells):
            return
        nonempty = [c for c in cells if c]
        joined = " ".join(nonempty)
        if joined.upper() in TABLE_HEADERS:
            self.section = "Plan summary" if joined.upper() == "PLAN SUMMARY" else "Healthcare provisions"
            return

        if nonempty[0] == "Plan Description" and len(nonempty) > 1:
            self.plan = nonempty[1]
            self.section = "Plan summary"
            self.add("", "Plan Description", self.plan, page)
            return

        plan_row = not cells[0] or self.is_plan_label(cells[0])
        rest = [c for c in (cells[1:] if plan_row else cells) if c]
        if not rest:
            return

        if not plan_row and len(rest) == 1:
            text = rest[0]
            if self.is_heading(text):
                self.section = text
            elif any(ch.isalpha() for ch in text):
                for point in note_points(text):
                    self.add("", point, "", page)
            return

        if plan_row and len(cells) > 4 and not cells[1] and not cells[2] and self.records:
            # A small table nested inside the previous item (item and description columns empty,
            # e.g. a reimbursement grid under exclusion 1). Keep it with that item.
            prev = self.records[-1]
            prev.limit = f"{prev.limit} [{' | '.join(rest)}]".strip()
            return

        if plan_row and len(rest) == 1:
            # A row that only carries more description text continues the previous record
            # (tables often break mid-sentence, including across pages).
            if self.records and self.records[-1].plan == self.plan:
                prev = self.records[-1]
                prev.description = f"{prev.description} {rest[0]}".strip()
            return

        item = rest[0] if ITEM_NO.match(rest[0]) else ""
        body = rest[1:] if item else rest
        sub = SUB_ITEM.match(item)
        if sub and not self.section.startswith(sub.group(1) + ".") and sub.group(1) in self.page_headings:
            self.section = self.page_headings[sub.group(1)]
        if item and EXCLUSION_NO.match(item) and self.section != EXCLUSIONS:
            self.section = EXCLUSIONS         # the heading row is sometimes missing from the table
        if len(body) == 1:
            description, limit = body[0], ""
        else:
            description, limit = body[0], " ".join(body[1:])

        # The plan summary splits the MBL over two rows: "Benefit Type | MBL" then
        # "Benefit Amount | Full | Php 170,000.00 | ...". Fold the type into the amount.
        if self.section == "Plan summary" and description == "Benefit Type":
            self.pending_benefit_type = limit
            return
        if self.section == "Plan summary" and description == "Benefit Amount" and self.pending_benefit_type:
            description = f"Benefit Amount ({self.pending_benefit_type})"
            if self.pending_benefit_type.upper() == "MBL":
                description += " — Maximum Benefit Limit"
            self.pending_benefit_type = None
        self.add(item, description, limit, page)


NOTE_MARK = r"(?:\d{1,2}|[a-z]|I{1,3}|IV|VI{0,3}|IX|X)\.\s+(?=[A-Z(\"])"
NOTE_POINT = re.compile(r"(?<!\S)" + NOTE_MARK)
NOTE_POINT_START = re.compile(r"^(?:Notes?\s*:\s*)?" + NOTE_MARK)            
NOTES_LABEL = re.compile(r"\bNotes?\s*:\s*", re.I)
CAPS_HEADING = re.compile(r"^[A-Z]{4,}(?:\s+[A-Z]{2,})+")                  
NOTE_MAX = 1200
TEMPLATE_LABEL = re.compile(r"\(e\.g\.|^SPECIAL INSTRUCTIONS\b|^IV\. Special Benefit Provisions$")


def note_points(text: str) -> list[str]:
    """Split a note at its numbered points (1., 2., a., b., I., II.). The same point then reads the
    same wherever it is printed, so its copies on every plan's pages merge into one group."""
    text = NOTES_LABEL.sub("", clean(text))
    cuts = [0] + [m.start() for m in NOTE_POINT.finditer(text) if m.start() > 0]
    points = [text[a:b].strip() for a, b in zip(cuts, cuts[1:] + [len(text)])]
    return [pt for pt in points if any(ch.isalpha() for ch in pt)]


def table_words(tables) -> set:
    return {w for t in tables for row in t for c in row if c for w in re.findall(r"\w+", str(c).lower())}


def page_headings(page: dict) -> dict:
    """Numbered section headings printed on the page, by number: {"2": "2. IN-PATIENT CARE"}."""
    lines = [line.strip() for line in page["text"].splitlines()]
    return {line.split(".")[0]: line for line in lines if NUMBERED_HEADING.match(line)}


def free_text_lines(page: dict, section: str) -> list[tuple]:
    """(section, line) for each line of page text that isn't inside a table (notes, special
    instructions). The section starts as the one open at the top of the page and follows the
    headings printed down the page."""
    words = table_words(page["tables"])
    kept = []
    for line in page["text"].splitlines():
        line = line.strip()
        toks = re.findall(r"\w+", line.lower())
        if not toks or re.match(r"^page [\d,]+ of [\d,]+$", line.lower()):
            continue
        if NUMBERED_HEADING.match(line) or line.lower() == EXCLUSIONS.lower():
            section = line
            continue
        if sum(t in words for t in toks) / len(toks) < 0.6:
            kept.append((section, line))
    return kept


def note_blocks(lines: list[tuple]) -> list[tuple]:
    """Join free-text lines into notes, across page breaks, starting a new note at each numbered
    point, ALL-CAPS heading or plan change. Each note keeps the page, plan and section where it starts."""
    blocks = []
    for page, plan, section, line in lines:
        if (not blocks or plan != blocks[-1][1] or NOTE_POINT_START.match(line) or CAPS_HEADING.match(line)
                or len(blocks[-1][3]) > NOTE_MAX):
            blocks.append([page, plan, section, line])
        else:
            blocks[-1][3] += " " + line
    return [(page, plan, section, point)
            for page, plan, section, text in blocks for point in note_points(text)
            if len(point) > 15 and not TEMPLATE_LABEL.search(point)]


def parse(pages: list[dict], account: str = "") -> list[Group]:
    p = _Parser()
    free_text = []        
    for page in pages:
        top_section = p.section
        p.page_headings = page_headings(page)
        for table in page["tables"]:
            for raw in table:
                p.row(raw, page["page"])
        free_text += [(page["page"], p.plan, section, line)
                      for section, line in free_text_lines(page, top_section)]
    for page_no, plan, section, point in note_blocks(free_text):
        p.records.append(Record(plan, section, "", point, "", page_no))

    groups: "OrderedDict[tuple, Group]" = OrderedDict()
    for r in p.records:
        key = r.content_key()
        g = groups.get(key)
        if g is None:
            g = groups[key] = Group(r.section, r.item, r.description, r.limit, account)
        if r.plan not in g.plans:
            g.plans.append(r.plan)
        if r.page not in g.pages:
            g.pages.append(r.page)
    return list(groups.values())
