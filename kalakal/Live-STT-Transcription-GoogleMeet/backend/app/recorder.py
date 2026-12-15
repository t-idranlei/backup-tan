import sounddevice as sd
import wave
import numpy as np
from datetime import datetime
import os
from app.config import Config

class Recorder:
    def __init__(self):
        self.sample_rate = Config.SAMPLE_RATE
        self.system_device = self._find_system_audio_device()
        self._log_audio_source()
        self._warm_up_mic()
        
        
    def _warm_up_mic(self):
        """Warm up the microphone to avoid 2-second delay"""
        print("🎤 Warming up microphone...")
        try:
            sd.rec(
                int(1 * self.sample_rate),
                samplerate=self.sample_rate,
                channels=1,
                dtype=np.int16,
                device=self.system_device
            )
            sd.wait()
            print("✅ Microphone ready!")
        except Exception as e:
            print(f"⚠️ Mic warm-up failed: {e}")
    
    def _find_system_audio_device(self):
        """Find system audio device for Google Meet capture"""
        devices = sd.query_devices()
        
        
        for i, dev in enumerate(devices):
            if 'CABLE' in dev['name'] or 'VB' in dev['name']:
                print(f"✅ Found VB-Cable: {dev['name']} (ID: {i})")
                return i
        
        
        for i, dev in enumerate(devices):
            if 'loopback' in dev['name'].lower():
                print(f"✅ Found WASAPI loopback: {dev['name']} (ID: {i})")
                return i
        
        
        print("=" * 60)
        print("⚠️  WARNING: No system audio device found!")
        print("   VB-Cable or loopback device not detected.")
        print("   Audio will be captured from your DEFAULT MICROPHONE.")
        print("   To capture Google Meet audio, install VB-Cable:")
        print("   https://vb-audio.com/Cable/")
        print("=" * 60)
        
        return None
    
    def _log_audio_source(self):
        """Log where audio is coming from"""
        if self.system_device is not None:
            print("📌 Audio source: SYSTEM AUDIO (Google Meet, Zoom, etc.)")
        else:
            print("📌 Audio source: DEFAULT MICROPHONE (fallback)")
    
    def record(self, seconds=None):
        if seconds is None:
            seconds = Config.RECORD_SECONDS
        
        if self.system_device is not None:
            print(f"🎤 Recording from system audio for {seconds} seconds...")
        else:
            print(f"🎤 Recording from microphone for {seconds} seconds...")
        
        recording = sd.rec(
            int(seconds * self.sample_rate),
            samplerate=self.sample_rate,
            channels=1,
            dtype=np.int16,
            device=self.system_device
        )
        
        sd.wait()  # ← BLOCKING: Waits until recording is done
        print("✅ Recording Complete")
        return recording
    
    def save(self, recording, filename=None):
        if filename is None:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"recording_{timestamp}.wav"
            
        filepath = os.path.join(Config.AUDIO_FOLDER, filename)
        
        with wave.open(filepath, 'wb') as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(self.sample_rate)
            wf.writeframes(recording.tobytes())
        
        print(f"💾 Saved: {filepath}")
        return filepath
    
    def record_and_save(self, seconds=None):
        audio = self.record(seconds)  # ← BLOCKING
        return self.save(audio)
    
    def record_to_bytes(self, seconds=None):
        """Record and return bytes. BLOCKING - waits for recording to complete."""
        if seconds is None:
            seconds = Config.RECORD_SECONDS
        
        recording = self.record(seconds)  # ← BLOCKING
        return recording.tobytes()
    
    def list_devices(self):
        """Helper: List all audio devices"""
        devices = sd.query_devices()
        print("\n🎧 Audio Devices:")
        for i, dev in enumerate(devices):
            print(f"  {i}: {dev['name']}")
            print(f"     Inputs: {dev['max_input_channels']}, Outputs: {dev['max_output_channels']}")
        print()