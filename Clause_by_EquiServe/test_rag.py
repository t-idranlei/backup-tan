import os
from dotenv import load_dotenv

# Load variables from .env file into the environment
load_dotenv()

# --- TEMP FOLDER FIX ---
TMP_DIR = os.path.join(os.getcwd(), "tmp")
os.makedirs(TMP_DIR, exist_ok=True)
os.environ["TMP"] = os.environ["TEMP"] = TMP_DIR
# ----------------------

import ollama
import chromadb
from pypdf import PdfReader
from chromadb.api.types import Documents, EmbeddingFunction, Embeddings
import anthropic

# Kunin ang key sa .env file
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY")

if not ANTHROPIC_API_KEY:
    print("⚠️ WARNING: ANTHROPIC_API_KEY is missing from .env file.")
    print("The local AI will work, but escalation to Claude will fail.")

class OllamaEmbedder(EmbeddingFunction):
    def __init__(self):
        pass
    def __call__(self, input: Documents) -> Embeddings:
        response = ollama.embed(model='nomic-embed-text', input=list(input))
        return response['embeddings']

PDF_PATH = r"docs\basa\C01350-18_C01350-01_BASA_ONE FOOD GROUP MANAGEMENT SERVICES INC._2025_REV09021110AM_20250904033728PM.pdf"
CHROMA_PATH = os.path.join(os.getcwd(), "chroma_db")

print("1. Reading PDF...")
reader = PdfReader(PDF_PATH)
text = ""
for page in reader.pages:
    text += page.extract_text() + "\n"

print("2. Chunking text...")
chunk_size = 1000
overlap = 200
chunks = []
for i in range(0, len(text), chunk_size - overlap):
    chunk = text[i:i + chunk_size]
    if len(chunk.strip()) > 50:
        chunks.append(chunk)
print(f"   Found {len(chunks)} chunks.")

print("3. Setting up ChromaDB...")
client = chromadb.PersistentClient(path=CHROMA_PATH)

try:
    collection = client.get_collection(name="basa_collection", embedding_function=OllamaEmbedder())
    print(f"✓ Found existing database with {collection.count()} chunks. Skipping embedding!")
except Exception:
    # (Yung embedding logic dito, same sa previous code para hindi na ulitin)
    print("No existing DB found. Please run the indexing script first.")
    exit()

def ask_hybrid_api_first(question):
    print(f"\n5. Asking: {question}")
    
    # Step A: Retrieve context from ChromaDB (pareho pa rin)
    results = collection.query(query_texts=[question], n_results=10)
    
    print("\n--- RETRIEVED CHUNKS ---")
    for idx, doc in enumerate(results['documents'][0]):
        print(f"[Chunk {idx+1}] {doc[:150].replace(chr(10), ' ')}...") 
    print("------------------------")
    
    context = "\n---\n".join(results['documents'][0])

    prompt = f"""Answer the question using ONLY the context below.
Include the exact quote if you find it.
If the answer is not in the context, say "No value indicated in the document."

Context:
{context}

Question: {question}"""

    # --- PRIMARY: CLAUDE API ---
    try:
        print("\n6. Thinking (Primary: Claude API)...")
        claude = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY, timeout=10.0) # 10 sec timeout para di mag-hang
        
        claude_response = claude.messages.create(
            model="claude-haiku-5-5", 
            max_tokens=500,
            messages=[{"role": "user", "content": prompt}]
        )
        answer = next((block.text for block in claude_response.content if block.type == "text"), "").strip()
        print("\n--- ANSWER (via Claude API) ---")
        print(answer)
        print("------------------------------")
        return # Tapos na, huwag nang tumawag kay Ollama

    # --- FALLBACK: LOCAL OLLAMA ---
    except Exception as e:
        print(f"\n⚠️ Claude API failed ({str(e)}). Falling back to Local Ollama...")
        
        try:
            response = ollama.chat(model='gemma-basa', messages=[{'role': 'user', 'content': prompt}])
            answer = response['message']['content'].strip()
            print("\n--- ANSWER (via Local Ollama Fallback) ---")
            print(answer)
            print("------------------------------")
        except Exception as ollama_error:
            print(f"\n❌ Both Primary and Fallback failed. Ollama error: {ollama_error}")


# Run the test
ask_hybrid_api_first("What are the nine major hospitals?")