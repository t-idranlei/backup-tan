# """
# audio_analyzer.py - Audio analysis utilities for detecting one-sided calls.
# """

# import librosa
# import numpy as np

# def detect_one_sided_call(audio_path: str, silence_threshold_seconds: int = 10) -> dict:
    
#     try:
#         audio, sr = librosa.load(audio_path, mono=False)
#     except Exception as e:
#         return {
#             "is_one_sided": False,
#             "error": f"Failed to load audio: {str(e)}"
#         }
    
#     if audio.ndim == 1:
#         return{
#             "is_one_sided": False,
#             "message": "Cannot detect one-sided calls."
#         }
        
#     left_channel = audio[0]
#     right_channel = audio[1]
    
#     frame_length = int(sr * 0.05)   
#     hop_length = int(sr*0.025)

# ON HOLD
    
        