"""Turn a question plus retrieved sources into an answer, with Claude first and local Ollama as fallback."""
import anthropic
import ollama

CLAUDE_MODEL = "claude-haiku-5-5"
LOCAL_MODEL = "gemma-basa"

SYSTEM_PROMPT = """You answer questions about HMO benefits documents (BASAs), one per client account. \
You are given numbered sources. Each source is one row of a benefit table, with its account, the plans \
it applies to and the pages it appears on in that account's BASA. Agents read your answer while on a \
call with a member, so the answer must come first.

Answer format:
1. First line: the direct answer in bold, for example **Covered**, **Not covered**, **Php 170,000.00 per year**, \
**Depends on the member's plan** or **Not mentioned in the BASA**, then a few words of context.
2. Then the details as short bullets: which plans or accounts, limits and conditions. Skip this part \
when the first line already says everything.
3. Cite each fact like [S2, pages 19, 37, 55]: at most three pages per source, copied from that source.
Keep the whole answer under about 120 words unless the question asks for a list.

Rules:
- Use only the sources. Never add facts from outside them.
- Only use sources from the account the question is about. If the question names no account and the \
sources come from more than one, give the value for each account and name it.
- Many plans share the same benefit. If the value is the same for every plan the question is \
about, say it once and name those plans. If it differs, list each plan with its value.
- A loosely named plan such as "Platinum - EXECUTIVES" covers every plan whose name contains \
those words, including its affiliate versions (PB, RMC, OMM, EVG, RCI, ARG, CO) and dependents' plans; \
say which ones you counted.
- MBL means Maximum Benefit Limit.
- Only give values for the plans the question asks about. If it names no plan and the value \
depends on the plan, say that it depends on the member's plan instead of listing other plans' amounts.
- If the sources answer only part of the question, answer that part and say what the document \
does not state.
- If no source names what the question asks about, start with **Not mentioned in the BASA**. Then, if a \
source covers something it directly involves (such as a device, implant or medicine used in a procedure), \
give that source's value with its citation and say it is related, not the item itself. \
Don't guess how the item itself is covered.
- If no source is related at all, reply exactly: No value indicated in the document.
- Reply in the language of the question (English or Taglish)."""

REWRITE_PROMPT = """Rewrite this question about an HMO benefits document as a short English search \
query in the document's wording. The document uses terms like MBL (Maximum Benefit Limit), \
in-patient care, confinement, out-patient, emergency care, exclusions, Not Covered, provider access, \
major hospitals. Translate Tagalog or Taglish to English, and add the formal medical term next to \
everyday words (e.g. dental cleaning -> oral prophylaxis, check-up -> annual check-up ACU, \
pregnancy -> maternity). For a medical procedure, always add its common name and the devices, \
implants or medicines it uses, even when the question doesn't mention them (e.g. knee replacement -> \
total knee arthroplasty, knee implant; angioplasty -> heart catheterization, vascular stent). \
If the question asks whether something is covered, also add exclusions, Not Covered and the \
condition's formal or medical name (e.g. hair loss -> alopecia; weight loss -> obesity treatment). \
Keep any company, plan, hospital or benefit the question names, \
and add nothing else the question doesn't ask about. Reply with the query only.

Question: {question}"""


def make_client(api_key):
    return anthropic.Anthropic(api_key=api_key, timeout=30.0, max_retries=1) if api_key else None


def _text(response) -> str:
    if response.stop_reason == "refusal":
        raise RuntimeError("Claude declined to answer")
    return "".join(b.text for b in response.content if b.type == "text").strip()


def search_query(client, question: str) -> str:
    """The question plus a rewrite in the document's wording (handles Taglish and loose terms)."""
    if client is None:
        return question
    try:
        response = client.messages.create(
            model=CLAUDE_MODEL, max_tokens=1000, output_config={"effort": "low"},
            messages=[{"role": "user", "content": REWRITE_PROMPT.format(question=question)}])
        rewritten = _text(response)
    except (anthropic.APIError, RuntimeError):
        return question
    return f"{question}\n{rewritten}" if rewritten and rewritten != question else question


def build_prompt(question: str, hits) -> str:
    sources = "\n\n".join(h.as_context(f"S{i}") for i, h in enumerate(hits, 1))
    return f"Sources:\n\n{sources}\n\nQuestion: {question}"


def ask_claude(client, prompt: str) -> str:
    response = client.messages.create(
        model=CLAUDE_MODEL, max_tokens=4000, system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": prompt}])
    return _text(response)


def ask_local(prompt: str) -> str:
    response = ollama.chat(
        model=LOCAL_MODEL,
        messages=[{"role": "system", "content": SYSTEM_PROMPT}, {"role": "user", "content": prompt}],
        # Ollama's default 2,048-token context silently cuts off the sources; the prompt is ~4k tokens.
        options={"num_ctx": 8192},
        # Gemma's hidden reasoning took most of the ~4 minutes per answer on this CPU.
        think=False,
    )
    return response["message"]["content"].strip()


def answer(client, prompt: str, on_fallback=None) -> tuple[str, str]:
    """Returns (answer, engine). Uses Claude when a client is given, else or on failure Ollama."""
    if client is not None:
        try:
            return ask_claude(client, prompt), "Claude API"
        except (anthropic.APIError, RuntimeError) as e:
            if on_fallback:
                on_fallback(e)
    return ask_local(prompt), "Local Ollama"
