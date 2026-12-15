"""Re-run Clause's test questions and check the answers. Run: python check_answers.py"""
import os
from dotenv import load_dotenv

load_dotenv()

# Python on this PC can't write to %TEMP%, so keep temp files in the project (must run before the imports below).
TMP_DIR = os.path.join(os.getcwd(), "tmp")
os.makedirs(TMP_DIR, exist_ok=True)
os.environ["TMP"] = os.environ["TEMP"] = TMP_DIR

import answering
from retrieval import Retriever


ONE_FOOD = "ONE FOOD GROUP MANAGEMENT SERVICES INC. 2025 (C01350-18)"
EQUICOM = "EQUICOM SERVICES, INC. 2026 (C75986-01)"
# must_include: every text here has to appear in the answer.
# must_not_include: none of these may appear. Checks ignore upper/lower case.
CASES = [
    {"question": "What is the MBL amount for Platinum - EXECUTIVES?",
     "account": ONE_FOOD,
     "must_include": ["170,000"]},
    {"question": "What are the nine major hospitals?",
     "must_include": ["Asian Hospital", "Davao Doctors"]},
    {"question": "What is the tuition refund policy?",
     "must_include": ["No value indicated in the document"]},
    {"question": "Magkano kapag na-ospital sa St Luke's?","must_not_include": ["AMBALADA", "500,000", "120,000"]},
    {"question": "What are the standard exclusions for high-risk occupations?",
     "must_include": ["not covered", "construction"]},
    {"question": "Are mental-related consultations covered for SILVER members?",
     "must_include": ["not covered"]},
    {"question": "Is phaco covered for Rank and File?",
     "account": EQUICOM,
     "must_include": ["intraocular lens", "not covered", "Rank and File"]},
]


def main():
    retriever = Retriever()
    client = answering.make_client(os.getenv("ANTHROPIC_API_KEY"))
    passed = 0
    for case in CASES:
        query = answering.search_query(client, case["question"])
        hits = retriever.search(query, account=case.get("account"))
        text, engine = answering.answer(client, answering.build_prompt(case["question"], hits))

        low = text.lower()
        missing = [s for s in case.get("must_include", []) if s.lower() not in low]
        unwanted = [s for s in case.get("must_not_include", []) if s.lower() in low]
        ok = not missing and not unwanted
        passed += ok

        print(f"{'PASS' if ok else 'FAIL'}  {case['question']}  ({engine})")
        if not ok:
            print("   missing:", missing, "| should not appear:", unwanted)
            print("   answer:", text[:500].replace("\n", " "))
    print(f"\n{passed}/{len(CASES)} passed")


if __name__ == "__main__":
    main()