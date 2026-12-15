"""Build Clause's search index from the BASA PDF.

  1. Extract text + tables from every page (cached in index/pages.jsonl; pdfplumber is slow).
  2. Parse table rows into benefit records that know their plan, section and page,
     and merge identical records across plans into groups (basa_parser.py).
  3. Store groups in SQLite with an FTS5 keyword index (index/clause.sqlite).
  4. Embed each group with nomic-embed-text into Chroma (index/chroma).

Run:  python index_basa.py            (reuses the page cache)
      python index_basa.py --fresh    (re-extracts the PDF too)
"""
import json
import os
import shutil
import sqlite3
import glob
import sys
import time
from concurrent.futures import ProcessPoolExecutor

from dotenv import load_dotenv

load_dotenv()

# Python on this PC can't write to %TEMP%, so point temp files at the project.
TMP_DIR = os.path.join(os.getcwd(), "tmp")
os.makedirs(TMP_DIR, exist_ok=True)
os.environ["TMP"] = os.environ["TEMP"] = TMP_DIR

import chromadb
import pdfplumber
import re

from basa_parser import parse
from retrieval import CHROMA_PATH, COLLECTION, DB_PATH, DOC_PREFIX, INDEX_DIR, embed

BASA_DIR = os.path.join("docs", "basa")
PAGES_DIR = os.path.join(INDEX_DIR, "pages")
EMBED_BATCH = 64



def account_name(path: str) -> str:
    """'C01468-19_BASA_JG SUMMIT GROUP OF COMPANIES_2026_REV…' -> 'JG SUMMIT GROUP OF COMPANIES 2026 (C01468-19)'."""
    stem = os.path.splitext(os.path.basename(path))[0]
    m = re.search(r"_BASA_(.+?)_(\d{4})_", stem)
    if not m:
        return stem
    return f"{m.group(1)} {m.group(2)} ({stem.split('_')[0]})"

def _extract_range(job):
    path, start, end = job
    with pdfplumber.open(path) as pdf:
        return [{"page": n + 1,
                 "text": pdf.pages[n].extract_text() or "",
                 "tables": pdf.pages[n].extract_tables()} for n in range(start, end)]


def extract_pages(path: str, cache: str) -> list[dict]:
    with pdfplumber.open(path) as pdf:
        total = len(pdf.pages)
    jobs = [(path, s, min(s + 60, total)) for s in range(0, total, 60)]
    pages, t = [], time.time()
    with ProcessPoolExecutor(max_workers=max(1, (os.cpu_count() or 2) - 1)) as ex:
        for done, chunk in enumerate(ex.map(_extract_range, jobs), 1):
            pages.extend(chunk)
            print(f"   [{done}/{len(jobs)}] {time.time() - t:.0f}s", flush=True)
    with open(cache, "w", encoding="utf-8") as f:
        for p in pages:
            f.write(json.dumps(p, ensure_ascii=False) + "\n")
    return pages


def load_pages(path: str, fresh: bool) -> list[dict]:
    stem = os.path.splitext(os.path.basename(path))[0]
    cache = os.path.join(PAGES_DIR, stem + ".jsonl")
    if not fresh and os.path.exists(cache):
        with open(cache, encoding="utf-8") as f:
            return [json.loads(line) for line in f]
    return extract_pages(path, cache)
    if not fresh and os.path.exists(PAGES_CACHE):
        with open(PAGES_CACHE, encoding="utf-8") as f:
            return [json.loads(line) for line in f]
    return extract_pages()


def build_sqlite(groups):
    if os.path.exists(DB_PATH):
        os.remove(DB_PATH)
    db = sqlite3.connect(DB_PATH)
    db.executescript("""
        CREATE TABLE groups (id INTEGER PRIMARY KEY, account TEXT, section TEXT, item TEXT, description TEXT, limit_text TEXT, plans TEXT, pages TEXT);
        CREATE VIRTUAL TABLE groups_fts USING fts5(body, tokenize = 'porter unicode61');
    """)
    for gid, g in enumerate(groups):
        db.execute("INSERT INTO groups VALUES (?,?,?,?,?,?,?,?)",
                   (gid, g.account, g.section, g.item, g.description, g.limit,
                    json.dumps(g.plans), json.dumps(g.pages)))
        db.execute("INSERT INTO groups_fts (rowid, body) VALUES (?, ?)", (gid, g.search_text()))
    db.commit()
    db.close()


def build_chroma(groups):
    if os.path.exists(CHROMA_PATH):
        shutil.rmtree(CHROMA_PATH)
    col = chromadb.PersistentClient(path=CHROMA_PATH).create_collection(
        COLLECTION, metadata={"hnsw:space": "cosine"})
    t = time.time()
    for i in range(0, len(groups), EMBED_BATCH):
        batch = groups[i:i + EMBED_BATCH]
        texts = [g.embed_text() for g in batch]
        col.add(ids=[str(i + j) for j in range(len(batch))],
            embeddings=embed(texts, DOC_PREFIX), documents=texts,
            metadatas=[{"account": g.account} for g in batch])
        done = min(i + EMBED_BATCH, len(groups))
        if done % (EMBED_BATCH * 10) == 0 or done == len(groups):
            print(f"   [{done}/{len(groups)}] {time.time() - t:.0f}s", flush=True)


if __name__ == "__main__":
    os.makedirs(PAGES_DIR, exist_ok=True)
    start = time.time()
    fresh = "--fresh" in sys.argv
    groups = []
    for path in sorted(glob.glob(os.path.join(BASA_DIR, "*.pdf"))):
        account = account_name(path)
        print(f"\n== {account}")
        print("1. Loading pages...")
        pages = load_pages(path, fresh)
        print(f"   {len(pages)} pages")
        print("2. Parsing benefit tables into records and merging duplicates...")
        doc_groups = parse(pages, account)
        print(f"   {len(doc_groups)} unique groups")
        groups.extend(doc_groups)

    print(f"\n3. Building keyword index (SQLite FTS5) for {len(groups)} groups...")
    build_sqlite(groups)

    print("4. Embedding groups (nomic-embed-text -> Chroma)...")
    build_chroma(groups)

    print(f"\nDone in {time.time() - start:.0f}s. Index saved to {INDEX_DIR}")