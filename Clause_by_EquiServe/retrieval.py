"""Search over the structured BASA index built by index_basa.py."""

import json
import difflib
import os
import re
import sqlite3
from dataclasses import dataclass, field

import chromadb
import ollama

from basa_parser import plan_family, squash

INDEX_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "index")
DB_PATH = os.path.join(INDEX_DIR, "clause.sqlite")
CHROMA_PATH = os.path.join(INDEX_DIR, "chroma")
COLLECTION = "basa_groups"
EMBED_MODEL = "nomic-embed-text"
DOC_PREFIX, QUERY_PREFIX = "search_document: ", "search_query: "

STOPWORDS = set("""a an and are as at be by can do does for from has have how i if in is it its
me my of on or our please s sa so tell that the their there these this to us was we what
when where which who why will with you your ang ng mga ba po na""".split())

TAGLISH = {
    "magkano": "amount limit php", "presyo": "amount php", "bayad": "payment reimbursable",
    "ospital": "hospital confinement", "naospital": "hospital confinement in-patient",
    "gamot": "medicine", "ngipin": "dental", "doktor": "physician consultation",
    "sakit": "illness", "anak": "dependents children", "asawa": "spouse dependents",
    "magulang": "parents dependents", "kasama": "covered", "sakop": "covered",
    "hindi": "not", "libre": "covered free",
}

def embed(texts: list[str], prefix: str) -> list[list[float]]:
    return ollama.embed(model=EMBED_MODEL, input=[prefix + t for t in texts])["embeddings"]


# --- BAGONG HELPER PARA SA PLANS ---
def plans_text(plans: list, max_plans: int = 24) -> str:
    if len(plans) <= max_plans:
        return f"Plans: {'; '.join(plans)}"
    families = list(dict.fromkeys(plan_family(p) for p in plans))
    return f"All {len(plans)} plans fall under these plan types: {'; '.join(families)}"


# --- BAGONG HIT CLASS NA MAY MERGE LOGIC ---
@dataclass
class Hit:
    gid: int
    account: str
    section: str
    item: str
    description: str
    limit: str
    plans: list
    pages: list
    variants: list = field(default_factory=list)

    def heading(self) -> str:
        item = f"{self.item} " if self.item else ""
        return f"{self.section} › {item}{self.description}".strip(" ›")

    def merge_key(self) -> tuple:
        return (self.account, self.section, self.item, squash(self.description)[:60])

    def absorb(self, other: "Hit"):
        if not self.variants:
            self.variants = [(self.limit, list(self.plans))]
        for value, plans in self.variants:
            if squash(value) == squash(other.limit):
                plans.extend(p for p in other.plans if p not in plans)
                break
        else:
            self.variants.append((other.limit, list(other.plans)))
        self.plans += [p for p in other.plans if p not in self.plans]
        self.pages += [p for p in other.pages if p not in self.pages]

    def value_summary(self) -> str:
        if len(self.variants) > 1:
            return " / ".join(value or "—" for value, _ in self.variants)
        return self.limit

    def as_context(self, label: str, max_plans: int = 24) -> str:
        pages = ", ".join(map(str, self.pages[:3]))
        if len(self.pages) > 3:
            pages += f" (the same row repeats on {len(self.pages) - 3} more pages)"
        if len(self.variants) > 1:
            lines = "\n".join(f"- {value or 'no value given'}: {len(plans)} plan(s). {plans_text(plans, max_plans)}"
                              for value, plans in self.variants)
            body = f"Coverage / value differs by plan:\n{lines}"
        else:
            value = f"Coverage / value: {self.limit}\n" if self.limit else ""
            body = f"{value}Applies to {len(self.plans)} plan(s). {plans_text(self.plans, max_plans)}"
        return f"[{label}] {self.heading()}\nAccount: {self.account}\n{body}\nPages: {pages}"


class Retriever:
    def __init__(self):
        self.db = sqlite3.connect(DB_PATH, check_same_thread=False)
        self.col = chromadb.PersistentClient(path=CHROMA_PATH).get_collection(COLLECTION)

    def count(self) -> int:
        return self.db.execute("SELECT COUNT(*) FROM groups").fetchone()[0]
    
    def accounts(self) -> list[str]:
        return [r[0] for r in self.db.execute("SELECT DISTINCT account FROM groups ORDER BY account")]

    @staticmethod
    def keywords(question: str) -> list[str]:
        words = []
        for w in re.findall(r"[a-z0-9]+", question.lower().replace("-", "")):
            words.extend(TAGLISH.get(w, w).split())
        return [w for w in dict.fromkeys(words) if w not in STOPWORDS and len(w) > 1]

    def keyword_search(self, question: str, k: int, account: str | None = None) -> list[int]:
        terms = self.keywords(question)
        if not terms:
            return []
        sql = "SELECT rowid FROM groups_fts WHERE groups_fts MATCH ?"
        params = [" OR ".join(f'"{t}"' for t in terms)]
        if account:
            sql += " AND rowid IN (SELECT id FROM groups WHERE account = ?)"
            params.append(account)
        rows = self.db.execute(sql + " ORDER BY bm25(groups_fts) LIMIT ?", (*params, k)).fetchall()
        return [r[0] for r in rows]

    def vector_search(self, question: str, k: int, account: str | None = None) -> list[int]:
        res = self.col.query(query_embeddings=embed([question], QUERY_PREFIX), n_results=k,
                             where={"account": account} if account else None)
        return [int(i) for i in res["ids"][0]]

    def search(self, question: str, k: int = 12, pool: int = 40, account: str | None = None) -> list[Hit]:
        if account is not None and account not in self.accounts():
            known = self.accounts()
            close = difflib.get_close_matches(account, known, n=3, cutoff=0.4)
            hint = f"Did you mean: {'; '.join(close)}?" if close else f"Known accounts: {'; '.join(known)}"
            raise ValueError(f"Unknown account {account!r}. {hint}")
        scores: dict[int, float] = {}
        for ranking in (self.keyword_search(question, pool, account),
                        self.vector_search(question, pool, account)):
            for rank, gid in enumerate(ranking):
                scores[gid] = scores.get(gid, 0.0) + 1.0 / (60 + rank)
        ranked = sorted(scores, key=scores.get, reverse=True)
        if not ranked:
            return []
        rows = self.db.execute(
            f"SELECT id, account, section, item, description, limit_text, plans, pages FROM groups "
            f"WHERE id IN ({','.join('?' * len(ranked))})", ranked).fetchall()
        by_id = {r[0]: Hit(r[0], r[1], r[2], r[3], r[4], r[5], json.loads(r[6]), json.loads(r[7]))
                 for r in rows}
        merged: dict[tuple, Hit] = {}
        for gid in ranked:
            hit = by_id.get(gid)
            if hit is None:
                continue
            key = hit.merge_key()
            if key in merged:
                merged[key].absorb(hit)
            elif len(merged) < k:
                merged[key] = hit
        return list(merged.values())