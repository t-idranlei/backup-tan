 
import tkinter as tk
from tkinter import ttk
import customtkinter as ctk
import threading
from app.recorder import Recorder
from app.transcriber import Transcriber
from app.summarizer import Summarizer
from app.database import Database


class FloatingOverlay:
    def __init__(self):
        self.recorder = Recorder()
        self.transcriber = Transcriber()
        self.summarizer = Summarizer()
        self.db = Database()
        
        self.is_recording = False
        self.meeting_id = None
        self.transcripts = []
        
        self.root = ctk.CTk()
        self.root.title("Meeting Assistant")
        self.root.geometry("320x220")
        self.root.overrideredirect(True)
        self.root.attributes('-topmost', True)
        self.root.attributes('-alpha', 0.9)
        
        self.root.bind('<Button-1>',self.start_move)
        self.root.bind('<B1-Motion>', self.do_move)
        
        screen_width = self.root.winfo_screenwidth()
        self.root.geometry(f"320x220+{screen_width-340}+20")
        
        self._build_ui()

    def _build_ui(self):
        title_frame = ctk.CTkFrame(self.root, height=30, corner_radius=0)
        title_frame.pack(fill='x', pady=0)
        title_frame.pack_propagate(False)
        
        title_label = ctk.CTkLabel(title_frame, text="EquiLiveSTT", font=("Arial", 12, "bold"))
        title_label.pack(side='left', padx=10)
        
        close_btn=ctk.CTkButton(title_frame, text="X", width=30, command=self.root.quit)
        close_btn.pack(side='right', padx=5)
        
        content = ctk.CTkFrame(self.root)
        content.pack(fill='both', expand=True, padx=10, pady=10)
        
        self.status_label = ctk.CTkLabel(content, text="EquiLiveSTT-Recording Ready", font=("Arial", 14))
        self.status_label.pack(pady=5)
        
        self.meeting_id_label = ctk.CTkLabel(content, text="Ready", font=("Arial", 10))
        self.meeting_id_label.pack(pady=2)
        
        btn_frame = ctk.CTkFrame(content, fg_color="transparent")
        btn_frame.pack(pady=10)
        
        self.start_btn = ctk.CTkButton(btn_frame, text="▶ Start", command=self.start_recording, width=100)
        self.start_btn.pack(side='left', padx=5)
        
        self.stop_btn = ctk.CTkButton(btn_frame, text="⏹ Stop", command=self.stop_recording, width=100, state='disabled')
        
        self.stop_btn.pack(side='left', padx=5)
        
        self.transcript_box = ctk.CTkTextbox(content, height=60, font=("Arial", 10))
        self.transcript_box.pack(fill='x', pady=5)
        self.transcript_box.insert('1.0', "Transcripts will appeear here")
        self.transcript_box.configure(state='disabled')
    
    def start_move(self, event):
        self.x = event.x
        self.y = event.y
        
    def do_move(self, event):
        deltax = event.x - self.x
        deltay = event.y - self.y
        x = self.root.winfo_x() + deltax
        y = self.root.winfo_y() + deltay
        self.root.geometry(f"+{x}+{y}")
        
    
    def start_recording(self):
        self.is_recording = True
        self.meeting_id = self.db.create_meeting("Meeting")
        self.transcripts = []
        
        self.start_btn.configure(state='disabled')
        self.stop_btn.configure(state='normal')
        self.status_label.configure(text="Recording...")
        self.meeting_id_label.configure(text=f"Meeting: {self.meeting_id}")
        self.transcript_box.configure(state='normal')
        self.transcript_box.delete('1.0', 'end')
        self.transcript_box.insert('1.0',"Recording...")
        self.transcript_box.configure(state='disabled')
        
        self.recording_thread = threading.Thread(target=self._record_loop, daemon=True)
        self.recording_thread.start()
        
    def stop_recording(self):
        self.is_recording = False
        self.start_btn.configure(state='normal')
        self.stop_btn.configure(state='disabled')
        self.status_label.configure(text="Stopped")
        
        if self.transcripts:
            full_text = " ".join(self.transcripts)
            final_summary = self.summarizer.summarize(full_text)
            if final_summary:
                self.db.save_summary(self.meeting_id, final_summary)
                self.transcript_box.configure(state='normal')
                self.transcript_box.insert('end', f"\n\n 📋 Summary: {final_summary}")
                self.transcript_box.configure(state='disabled')
            
            self.db.end_meeting(self.meeting_id)
    
    def _record_loop(self):
        import time
        chunk_count=0
        
        while self.is_recording:
            
            chunk_count+=1
            
            audio_file = self.recorder.record_and_save()
            text = self.transcriber.transcribe(audio_file)
            
            if text:
                self.transcripts.append(text)
                self.db.save_transcript(self.meeting_id, text)
                
                self.root.after(0, self._update_transcript, text, chunk_count)
                
                if chunk_count % 3 == 0 and len(self.transcripts) >= 3:
                    combined = " ".join(self.transcripts[-6:])
                    summary = self.summarizer.summarize(combined)
                    
                    if summary:
                        self.db.save_summary(self.meeting_id, summary)
                        self.root.after(0, self._update_summary, summary)
                        
            time.sleep(0.5)
    
    def _update_transcript(self, text, chunk):
        self.transcript_box.configure(state='normal')
        self.transcript_box.insert('end', f"[{chunk}] {text}\n")
        self.transcript_box.see('end')
        self.transcript_box.configure(state='disabled')
        
    def _update_summary(self,summary):
        self.transcript_box.configure(state='normal')
        self.transcript_box.insert('end', f"📋 Summary: {summary}\n")
        self.transcript_box.see('end')
        self.transcript_box.configure(state='disabled')
        
    def run(self):
        self.root.mainloop()
        