"""
stt_service.py - Speech-to-Text with audio normalization
"""

import os
import time
import subprocess
import torch
from pathlib import Path
from faster_whisper import WhisperModel
from groq import Groq
from dotenv import load_dotenv

# ── Environment ──────────────────────────────────────────────────────────────
load_dotenv()
os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"

# ── Constants ────────────────────────────────────────────────────────────────
GROQ_API_KEY = os.environ.get("GROQ_API_KEY")
STT_MODE = "faster-whisper"  # or "groq"
MODEL_SIZE = "large-v3"
CPU_THREADS = 4


# ── Audio Normalization ─────────────────────────────────────────────────────

def normalize_audio(input_path: str, output_path: str = None) -> str:
    """Normalize audio volume using FFmpeg loudnorm filter."""
    if not output_path:
        output_path = input_path.replace(".mp3", "_normalized.mp3")
    
    if Path(output_path).exists():
        return output_path
    
    cmd = ["ffmpeg", "-i", input_path, "-filter:a", "loudnorm", output_path, "-y"]
    
    try:
        subprocess.run(cmd, check=True, capture_output=True)
        print(f"✅ Audio normalized: {output_path}")
        return output_path
    except Exception as e:
        print(f"⚠️ Audio normalization failed: {e}")
        return input_path


# ── Load Model ──────────────────────────────────────────────────────────────

def load_model():
    """Load the selected STT model."""
    # TODO: Add Groq client initialization when STT_MODE == "groq"

# Currently only faster-whisper is supported regardless of STT_MODE
    if torch.cuda.is_available():
        device = "cuda"
        compute_type = "float16"
        print(f"[Device] GPU Detected!: {torch.cuda.get_device_name(0)}")
        
    else:
        device = "cpu"
        compute_type = "int8"
        print(f"[Device] No GPU - Running on CPU")
    
    print(f"[Device] Using compute_type: {compute_type}")
    print(f"[Model] Loading faster-whisper {MODEL_SIZE}...")
    
    model = WhisperModel(
        MODEL_SIZE, 
        device=device,
        compute_type=compute_type,
        cpu_threads=CPU_THREADS,
        num_workers=1
    )
    
    print("[Model] Model loaded successfully. \n")
    
    return model

# ── Transcription function ────────────────────────────────────────────────────────────

def transcribe(model, audio_path: str, language: str = "tl") -> str:
    """Transcribe audio using either Groq or faster-whisper."""
    
    print(f"[STT] Transcribing: {audio_path}")
    print(f"[STT] Language: {language}")
    
    start = time.time()
    
    # ── Detect which mode to use ──────────────────────────────────────────
    if STT_MODE == "groq":
        transcript = transcribe_groq(model, audio_path, language)
        print("Using Groq API")
    else:
        transcript = transcribe_faster_whisper(model, audio_path, language)
    
    duration = round(time.time() - start, 2)
    print(f"[STT] Completed in {duration}s")
    
    return transcript


def transcribe_groq(model, audio_path: str, language: str) -> str:
    """Transcribe using Groq API."""
    try:
        with open(audio_path, "rb") as audio_file:
            transcription = model.audio.transcriptions.create(
                file=(os.path.basename(audio_path), audio_file.read()),
                model="whisper-large-v3",
                language=language,
                response_format="json",
                temperature=0.0,
                prompt="This is an outbound collections call in Tagalog and English."
            )
        
        transcript = transcription.text.strip()
        if not transcript:
            print("[STT] No speech detected.")
            return ""
        return transcript
    
    except Exception as e:
        print(f"[STT] Groq error: {e}")
        raise


def transcribe_faster_whisper(model, audio_path: str, language: str) -> str:
    """Transcribe using local faster-whisper."""
    
    # ── Normalize audio ──────────────────────────────────────────────────
    normalized_path = normalize_audio(audio_path)
    
    segments, info = model.transcribe(
        normalized_path,
        language=language,
        beam_size=5,
        vad_filter=True,
        vad_parameters={
            "min_silence_duration_ms": 5000
        }
    )
    
    transcript_parts = []
    for segment in segments:
        transcript_parts.append(segment.text)
    
    transcript = " ".join(transcript_parts).strip()
    
    print(f"[STT] Detected language: {info.language}")
    print(f"[STT] Language probability: {info.language_probability:.2f}")
    
    # ── ✅ Always purge the normalized file ──────────────────────────────
    try:
        if Path(normalized_path).exists() and normalized_path != audio_path:
            Path(normalized_path).unlink()
            print(f"   🗑️ Deleted normalized file: {Path(normalized_path).name}")
    except Exception as e:
        print(f"   ⚠️ Could not delete normalized file: {e}")
    
    if not transcript:
        print("[STT] No speech detected.")
        return ""
    
    return transcript
    
    

    
   


    