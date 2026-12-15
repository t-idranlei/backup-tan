# """
# STT (Speech-to-Text) using HuggingFace whisper-large-v3
# --------------------------------------------------------
# Dependencies:
#     pip install transformers torch torchaudio

# Optional (for GPU acceleration):
#     pip install accelerate

# Usage:
#     python stt_whisper.py --audio path/to/audio.wav
#     python stt_whisper.py --audio path/to/audio.mp3 --language tl
# """

# import argparse
# import time
# import torch
# from transformers import AutoModelForSpeechSeq2Seq, AutoProcessor, pipeline


# # ── Constants ────────────────────────────────────────────────────────────────

# MODEL_ID = "openai/whisper-large-v3"


# # ── Device Setup ─────────────────────────────────────────────────────────────

# def get_device() -> tuple[str, torch.dtype]:
#     """
#     Detect the best available device.
#     Returns a (device_string, torch_dtype) tuple.

#     - CUDA (NVIDIA GPU)  → float16  (fast, memory-efficient)
#     - CPU                → float32  (slower, but works everywhere)
#     """
#     if torch.cuda.is_available():
#         device = "cuda:0"
#         dtype = torch.float16
#         print(f"[Device] GPU detected: {torch.cuda.get_device_name(0)}")
#     else:
#         device = "cpu"
#         dtype = torch.float32
#         print("[Device] No GPU detected — running on CPU (expect slower transcription)")

#     return device, dtype


# # ── Model Loader ─────────────────────────────────────────────────────────────

# def load_model(device: str, dtype: torch.dtype):
#     """
#     Load whisper-large-v3 from HuggingFace and return an ASR pipeline.

#     First run: downloads the model (~3GB) and caches it locally.
#     Subsequent runs: loads from cache (fast).
#     """
#     print(f"[Model] Loading {MODEL_ID} ...")
#     print("[Model] First run will download ~3GB — this is a one-time process.\n")

#     model = AutoModelForSpeechSeq2Seq.from_pretrained(
#         MODEL_ID,
#         torch_dtype=dtype,
#         low_cpu_mem_usage=True,
#         use_safetensors=True,
#     )
#     model.to(device)

#     processor = AutoProcessor.from_pretrained(MODEL_ID)

#     asr_pipeline = pipeline(
#         task="automatic-speech-recognition",
#         model=model,
#         tokenizer=processor.tokenizer,
#         feature_extractor=processor.feature_extractor,
#         torch_dtype=dtype,
#         device=device,
#     )

#     print("[Model] Model loaded successfully.\n")
#     return asr_pipeline


# # ── STT Function ─────────────────────────────────────────────────────────────

# def transcribe(
#     asr_pipeline,
#     audio_path: str,
#     language: str = "en",
# ) -> dict:
#     """
#     Transcribe an audio file and return a result dictionary.

#     Args:
#         asr_pipeline : The loaded HuggingFace ASR pipeline.
#         audio_path   : Path to the audio file (.wav, .mp3, .ogg, etc.)
#         language     : Language code (default: "en" for English).
#                        Use "tl" for Filipino/Tagalog,
#                        "fil" may also work depending on model version.

#     Returns:
#         {
#             "transcript" : str   — the full transcribed text,
#             "language"   : str   — language used,
#             "duration_s" : float — time taken to transcribe,
#         }
#     """
#     print(f"[STT] Transcribing: {audio_path}")
#     print(f"[STT] Language: {language}\n")

#     start = time.time()

#     result = asr_pipeline(
#         audio_path,
#         generate_kwargs={"language": language},
#         # chunk_length_s splits long audio into chunks for processing
#         # 30s is the standard Whisper context window
#         chunk_length_s=30,
#         # return_timestamps gives word-level timing (useful for future features)
#         return_timestamps=False,
#     )

#     duration = round(time.time() - start, 2)

#     transcript = result["text"].strip()

#     return {
#         "transcript": transcript,
#         "language": language,
#         "duration_s": duration,
#     }


# # ── Main (CLI entry point) ────────────────────────────────────────────────────

# def main():
#     parser = argparse.ArgumentParser(description="Transcribe audio using whisper-large-v3")
#     parser.add_argument("--audio",    required=True,  help="Path to the audio file")
#     parser.add_argument("--language", default="en",   help="Language code (default: en)")
#     args = parser.parse_args()

#     # 1. Detect device
#     device, dtype = get_device()

#     # 2. Load model
#     asr_pipeline = load_model(device, dtype)

#     # 3. Transcribe
#     result = transcribe(asr_pipeline, args.audio, args.language)

#     # 4. Output
#     print("=" * 60)
#     print("TRANSCRIPT")
#     print("=" * 60)
#     print(result["transcript"])
#     print("=" * 60)
#     print(f"Language : {result['language']}")
#     print(f"Duration : {result['duration_s']}s")
#     print("=" * 60)

#     # TODO: Pass result["transcript"] to AI Summarizer (next phase)


# if __name__ == "__main__":
#     main()