import os
from dotenv import load_dotenv

# --- TEMP FOLDER FIX ---
# Python on this PC can't write to %TEMP% (or %USERPROFILE%), so keep temp files in the project.
TMP_DIR = os.path.join(os.getcwd(), "tmp")
os.makedirs(TMP_DIR, exist_ok=True)
os.environ["TMP"] = os.environ["TEMP"] = TMP_DIR
# ----------------------

load_dotenv()

import streamlit as st

# --- UI DESIGN ---
# Draw the header before the heavy imports below, so the first load isn't a blank page.
st.set_page_config(page_title="EMILIA AI — BASA Assistant",
                   page_icon="assets/emilia-icon-head.png", layout="wide")

st.image("assets/emilia-logo-wide.png", width=360)
st.caption("EquiServe and Maxicare's Inquiry Lookup & Information Assistant")

# --- SETUP ---
# chromadb/ollama/anthropic take ~20s to import on first start; later reruns reuse them.
with st.spinner("Loading Clause… the first start takes about 25 seconds.", show_time=True):
    import answering
    from retrieval import Retriever

    ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY")

    @st.cache_resource
    def load_retriever():
        return Retriever()

    retriever = load_retriever()

# Sidebar for settings
with st.sidebar:
    st.header("Settings")
    api_mode = st.radio(
        "AI Engine:",
        ["Primary: Claude API", "Fallback: Local Ollama (Gemma)"]
    )
    accounts = retriever.accounts()
    account = st.selectbox("Account:", ["All accounts"] + accounts)
    st.info(f"Index: {retriever.count():,} benefit rows from {len(accounts)} BASA documents.")

# Chat interface
question = st.text_input("Ask a question about the BASA document:", placeholder="e.g., What are the nine major hospitals?")

if st.button("Ask Clause", type="primary"):
    if question:
        client = answering.make_client(ANTHROPIC_API_KEY) if "Claude" in api_mode else None

        # 1. Retrieve
        with st.spinner("Searching document..."):
            query = answering.search_query(client, question)
            hits = retriever.search(query, account=None if account == "All accounts" else account)

        with st.expander(f"📚 View Sources ({len(hits)})"):
            if query != question:
                st.caption(f"Also searched for: {query.splitlines()[-1]}")
            for i, h in enumerate(hits, 1):
                pages = ", ".join(map(str, h.pages[:15])) + (" …" if len(h.pages) > 15 else "")
                st.markdown(f"**[S{i}] {h.heading()}**  \n"
                            f"{h.value_summary() or '—'}  \n"
                            f"*{h.account} · {len(h.plans)} plan(s), pages {pages}*")

        # 2. Generate
        with st.spinner("Writing the answer..."):
            text, engine = answering.answer(
                client, answering.build_prompt(question, hits),
                on_fallback=lambda e: st.warning(f"⚠️ Claude failed ({e}). Falling back to Ollama..."))
        st.success(f"✅ Answered by {engine}")

        # 3. Show Answer
        st.subheader("Answer:")
        st.markdown(text)
    else:
        st.warning("Please enter a question.")
