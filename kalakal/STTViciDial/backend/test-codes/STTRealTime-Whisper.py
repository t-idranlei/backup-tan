import argparse
import asyncio
import io
import time
import wave
import torch
import websockets
import numpy as np
from transformers import AutoModelForSpeechSeq2Seq, AutoProcessor, pipeline

 # ── Constants ────────────────────────────────────────────────────────────────
 
MODEL_ID = "openai/whisper-large-v3"
HOST = "localhost"
PORT = 8765
SAMPLE_RATE = 16000 # EXPECTED FREQUENCY BY WHISPER ( IN HERTZ) = 16kHz
CHUNK_DURATION = 10       # seconds per chunk fed to Whisper
CHUNK_SAMPLES = CHUNK_DURATION * SAMPLE_RATE #CHUNK = 30*16000

# ── Device Setup ─────────────────────────────────────────────────────────────

def get_device() -> tuple[str,torch.dtype]:
    """Detect available device (Either GPU or CPU)"""
    if torch.cuda.is_available():
        device = "cuda:0"
        dtype  = torch.float16
        print(f"[Device] GPU detected: {torch.cuda.get_device_name(0)}")
    else:
        device = "cpu"
        dtype  = torch.float32
        print("[Device] No GPU — running on CPU (slower transcription)")

    return device, dtype

# ── Model Loader ─────────────────────────────────────────────────────────────

def load_model(device: str, dtype: torch.dtype):
    """
    Load whisper-large-v3 and return an ASR pipeline.
    First run downloads ~3GB and caches locally.
    """
    print(f"[Model] Loading {MODEL_ID} ...")
    print("[Model] First run will download ~3GB — one-time process.\n")

    model = AutoModelForSpeechSeq2Seq.from_pretrained(
        MODEL_ID,
        torch_dtype=dtype,
        low_cpu_mem_usage=True,
        use_safetensors=True,
    )
    model.to(device)

    processor = AutoProcessor.from_pretrained(MODEL_ID)

    asr_pipeline = pipeline(
        task="automatic-speech-recognition",
        model=model,
        tokenizer=processor.tokenizer,
        feature_extractor=processor.feature_extractor,
        torch_dtype=dtype,
        device=device,
    )

    print("[Model] Model loaded successfully.\n")
    return asr_pipeline

# ── Transcribe a PCM Chunk ────────────────────────────────────────────────────

def transcribe_chunk(asr_pipeline, pcm_bytes: bytes, language: str = "en") -> str:
    """
    Transcribe a raw PCM chunk.

    PCM bytes → numpy float32 array → Whisper ASR pipeline → transcript string

    Args:
        asr_pipeline : Loaded HuggingFace ASR pipeline
        pcm_bytes    : Raw PCM audio bytes (16kHz, 16-bit, mono)
        language     : Language code (default: "en", use "tl" for Tagalog)

    Returns:
        Transcribed text string for this chunk.
    """
    # Convert raw PCM bytes to numpy float32 array (Whisper's expected format)
    audio_array = np.frombuffer(pcm_bytes, dtype=np.int16).astype(np.float32)

    # Normalize from int16 range [-32768, 32767] to float32 range [-1.0, 1.0]
    audio_array /= 32768.0

    # Skip silent/empty chunks to avoid garbage transcription
    if np.abs(audio_array).max() < 0.01:
        return ""

    result = asr_pipeline(
        {"array": audio_array, "sampling_rate": SAMPLE_RATE},
        generate_kwargs={"language": language},
    )

    return result["text"].strip()

# ── WebSocket STT Server ──────────────────────────────────────────────────────
async def stt_server(asr_pipeline, language:str = "en" ):
    async def handle_connection(websocket):
        client = websocket.remote_address
        print(f"[Server] Gateway connected: {client}")
        print("[Server] Receiving PCM stream — transcribing live...\n")
        print("=" * 60)

        buffer         = b""       # accumulates raw PCM bytes
        full_transcript = []       # stores all chunk transcripts
        call_start     = time.time()

        try:
            async for message in websocket:

                # ── Call End Signal ──────────────────────────────────────────
                if isinstance(message, str) and message == "END_OF_CALL":
                    print("\n[Server] END_OF_CALL received.")

                    # Transcribe any remaining buffered audio
                    if buffer:
                        chunk_text = await asyncio.get_event_loop().run_in_executor(
    None, transcribe_chunk, asr_pipeline, buffer, language
)
                        if chunk_text:
                            full_transcript.append(chunk_text)
                            print(f"[Live] {chunk_text}")

                    # Print full call transcript
                    call_duration = round(time.time() - call_start, 2)
                    print("\n" + "=" * 60)
                    print("FULL CALL TRANSCRIPT")
                    print("=" * 60)
                    print(" ".join(full_transcript))
                    print("=" * 60)
                    print(f"Call Duration : {call_duration}s")
                    print("=" * 60)

                    # TODO: Pass full_transcript to AI Summarizer (next phase)
                    break

                # ── PCM Frame Received ───────────────────────────────────────
                buffer += message


                if len(buffer) >= CHUNK_SAMPLES * 2:  # *2 because int16 = 2 bytes
                    chunk_text = transcribe_chunk(asr_pipeline, buffer, language)
                    buffer = b""  # clear buffer for next chunk

                    if chunk_text:
                        full_transcript.append(chunk_text)
                        print(f"[Live] {chunk_text}")

        except websockets.exceptions.ConnectionClosedOK:
            print(f"\n[Server] Gateway disconnected cleanly: {client}")

        except websockets.exceptions.ConnectionClosedError as e:
            print(f"\n[Server] Gateway disconnected with error: {e}")

    print(f"[Server] STT WebSocket server listening on ws://{HOST}:{PORT}")
    async with websockets.serve(handle_connection, HOST, PORT, ping_timeout=300):
        await asyncio.Future() # Run Forever
#------------Transcription Gateway-------------------------------------
# To be provided by IT team? but not sure (this is collab)
# Once Gateway received, It's GO TIME!
# transcription worked using post-call method (Not real-time)

# ── Test Gateway (simulates ViciDial PCM stream) ──────────────────────────────
async def mock_gateway(audio_path: str):
    uri = f"ws://{HOST}:{PORT}"
    print(f"[Test Gateway] Connecting to STT server at {uri} ...")
    
    async with websockets.connect(uri, ping_timeout=300) as websocket:
        print(f"[Test Gateway] Connected. Streaming: {audio_path}\n")
        
        with wave.open(audio_path, "rb") as wav_file:
            frames_per_chunk = SAMPLE_RATE * CHUNK_DURATION
            bytes_per_frame = wav_file.getsampwidth()
            
            while True:
                pcm_data = wav_file.readframes(frames_per_chunk)
                
                if not pcm_data:
                    break
                
                await websocket.send(pcm_data)
                print(f"[Mock Gateway] Sent {len(pcm_data)} PCM bytes")
                
                 # Simulate real-time pacing — don't flood the server
                 
                await asyncio.sleep(CHUNK_DURATION * 5)
                
                # Signal End of call
                
        await websocket.send("END_OF_CALL")
        print("[Mock Gateway] END_OF_CALL sent. Stream complete.")
    
# ── Main Gateway Below ──────────────────────────────────────────────────────────────────────            

# ── Main ──────────────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="Real-time STT via WebSocket PCM stream")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--server", action="store_true", help="Start the STT WebSocket server")
    group.add_argument("--mock",   action="store_true", help="Run mock Gateway (simulate PCM stream)")
    parser.add_argument("--audio",    default=None, help="Path to .wav file (required for --mock)")
    parser.add_argument("--language", default="en", help="Language code (default: en, use tl for Tagalog)")
    
    args = parser.parse_args()
    
    if args.server:
        device, dtype = get_device()
        asr_pipeline = load_model(device,dtype)
        asyncio.run(stt_server(asr_pipeline, args.language))
        
    elif args.mock:
        if not args.audio:
            print("[Error] --mock requires --audio path/to/file.wav")
            
            return
        asyncio.run(mock_gateway(args.audio))
        
if __name__ == "__main__":
    main()
