from faster_whisper import WhisperModel
import os
from datetime import datetime
from app.config import Config

class Transcriber:
    def __init__(self):
        print(f"🧠 Loading Whisper Model: {Config.WHISPER_MODEL}")
        print(f"    Device: {Config.WHISPER_DEVICE.upper()}")
        print(f"    Compute: {Config.WHISPER_COMPUTE_TYPE}")
        
        self.model = WhisperModel(
            Config.WHISPER_MODEL,
            device=Config.WHISPER_DEVICE,
            compute_type=Config.WHISPER_COMPUTE_TYPE,
            cpu_threads=4,
            num_workers=1
        )
        print("✅ Faster-Whisper loaded!")
    
    def transcribe(self, audio_path):
        """
        Transcribe audio file to text
        
        Args:
            audio_path: Path to WAV file
            
        Returns:
            Transcribed text (string), empty string if no speech
        """
        print("📝 Transcribing...")
        
        try:
            segments, info = self.model.transcribe(
                audio_path,
                beam_size=5,
                language=Config.WHISPER_LANGUAGE,
                vad_filter=True,
                vad_parameters=dict(
                    threshold=0.5,
                    min_speech_duration_ms=250,
                    min_silence_duration_ms=5000
                )
            )
            
            # Collect all segments
            full_text = " ".join([segment.text for segment in segments])
            full_text = full_text.strip()
            
            if full_text:
                preview = full_text[:50] + "..." if len(full_text) > 50 else full_text
                print(f"💬 Text: {preview}")
                print(f"   Language: {info.language} (confidence: {info.language_probability:.2f})")
                return full_text
            else:
                print("⚠️ No Speech Detected")
                return ""
                
        except Exception as e:
            print(f"❌ Transcription failed: {e}")
            return ""
    
    def transcribe_bytes(self, audio_bytes):
        """
        Transcribe audio from bytes (for WebSocket)
        
        Args:
            audio_bytes: Raw audio data as bytes
            
        Returns:
            Transcribed text (string)
        """
        temp_file = os.path.join(Config.AUDIO_FOLDER, "temp_audio.wav")
        try:
            with open(temp_file, "wb") as f:
                f.write(audio_bytes)
            
            result = self.transcribe(temp_file)
            return result
        except Exception as e:
            print(f"❌ Bytes transcription failed: {e}")
            return ""
        finally:
            # Clean up temp file
            if os.path.exists(temp_file):
                os.remove(temp_file)
    
    def save_transcript(self, text, meeting_id=None):
        """
        Save transcript to text file
        
        Args:
            text: Transcript text
            meeting_id: Optional meeting ID for reference
            
        Returns:
            Path to saved file
        """
        # Use single timestamp for consistency
        timestamp = datetime.now()
        filename = f"transcript_{timestamp.strftime('%Y%m%d_%H%M%S')}.txt"
        filepath = os.path.join(Config.TRANSCRIPT_FOLDER, filename)
        
        with open(filepath, "w", encoding="utf-8") as f:
            f.write(f"Meeting ID: {meeting_id}\n")
            f.write(f"Timestamp: {timestamp.strftime('%Y-%m-%d %H:%M:%S')}\n")
            f.write("-" * 50 + "\n\n")
            f.write(text)
        
        print(f"📄 Transcript saved: {filepath}")
        return filepath

# Quick test (optional)
if __name__ == "__main__":
    # Test with existing audio file
    transcriber = Transcriber()
    
    # Find any WAV in audio folder
    import glob
    audio_files = glob.glob(f"{Config.AUDIO_FOLDER}/*.wav")
    if audio_files:
        text = transcriber.transcribe(audio_files[0])
        if text:
            transcriber.save_transcript(text)
            print(f"\n✅ Transcribed: {text[:100]}...")
    else:
        print("No audio files found. Run recorder.py first.")