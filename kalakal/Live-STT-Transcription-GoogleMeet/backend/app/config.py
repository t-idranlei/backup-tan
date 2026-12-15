import os
import sys
from dotenv import load_dotenv
from functools import lru_cache

# Windows consoles often use cp1252; avoid UnicodeEncodeError on emoji/log output.
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

load_dotenv()

@lru_cache(maxsize=1)
def get_device():
    """Detect Either CPU/GPU is available (cached)"""
    try:
        import torch
        if torch.cuda.is_available():
            print("GPU Detected! Using CUDA")
            return "cuda"
        else:
            print("No GPU Detected. Using CPU")
            return "cpu"
    except ImportError:
        print("PyTorch not found. Using CPU")
        return "cpu"

def get_compute_type():
    """Get optimal compute type for device"""
    device = get_device()
    if device == "cuda":
        return "float16"
    else:
        return "int8"

class Config:
    
    # ===== CONSTANTS =====
    SAMPLE_RATE = 16000
    RECORD_SECONDS = 30
    
    
    WHISPER_MODEL = "medium"
    WHISPER_DEVICE = get_device()           
    WHISPER_COMPUTE_TYPE = get_compute_type()
    WHISPER_LANGUAGE = None
    
    
    OLLAMA_URL = "http://localhost:11434"
    OLLAMA_MODEL = "llama3"
    OLLAMA_TIMEOUT = 90
    OLLAMA_RETRIES = 3
    
    SUMMARIZER_TEMPERATURE = 0.1
    SUMMARIZER_MAX_TOKENS = 150
    
    DATABASE_PATH = "data/meetings.db"
    AUDIO_FOLDER = "data/audio"
    TRANSCRIPT_FOLDER = "data/transcripts"
    
   
    API_TITLE = "Google Meet Speech-to-text Tool API"
    API_VERSION = "1.0.0"
    
    @classmethod
    def setup(cls):
        db_dir = os.path.dirname(cls.DATABASE_PATH)
        if db_dir:
            os.makedirs(db_dir, exist_ok=True)
        os.makedirs(cls.AUDIO_FOLDER, exist_ok=True)
        os.makedirs(cls.TRANSCRIPT_FOLDER, exist_ok=True)
        print("✅ Folders ready")

Config.setup()