# file_watcher.py

import os
import time
from pathlib import Path
from datetime import datetime
from typing import Callable, Optional
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler

ACCOUNT_TYPE_FILTER = None

def parse_filename(filename: str) -> dict[str, str]:
    name = os.path.splitext(filename)[0]
    parts = name.split("-", 3)
    
    if len(parts) != 4:
        raise ValueError(
            f"Invalid filename format: {filename}\n"
            f"Expected: ISODate-AgentID-ContactNumber-AccountType.mp3"
        )
    
    iso_date, agent_id, contact_number, account_type = parts
    
    try:
        datetime.strptime(iso_date, "%Y%m%d")
    except ValueError:
        raise ValueError(f"Invalid date format: {iso_date}. Expected: YYYYMMDD")
    
    return {
        "iso_date": iso_date,
        "agent_id": agent_id,
        "contact_number": contact_number,
        "account_type": account_type,
    }


class RecordingsHandler(FileSystemEventHandler):
    def __init__(self, callback: Optional[Callable] = None):
        super().__init__()
        self.processed_files = set()
        self.callback = callback
        self.last_processed = {}  # Track when files were last processed
    
    def on_any_event(self, event):
        print(f"🔔 EVENT: {event.event_type} - {event.src_path}")
        
        # Handle created, moved, and modified events
        if event.event_type not in ["created", "moved", "modified"]:
            return
        
        if event.is_directory:
            return
        
        if event.event_type == "moved":
            file_path = event.dest_path
        else:
            file_path = event.src_path
        
        if not file_path.lower().endswith(".mp3"):
            return
        
        filename = Path(file_path).name
        
        # Prevent duplicate processing of the same file
        current_time = time.time()
        if filename in self.last_processed:
            if current_time - self.last_processed[filename] < 2:  # 2 second cooldown
                print(f"⏭️ Skipping {filename} (processed recently)")
                return
        
        # Apply account type filter
        print(f"🔍 Checking: '{filename}' | Filter: '{ACCOUNT_TYPE_FILTER}'")
        
        if ACCOUNT_TYPE_FILTER and ACCOUNT_TYPE_FILTER not in filename:
            print(f"⏭️ Skipping {filename} (not {ACCOUNT_TYPE_FILTER})")
            return
        
        # Wait a moment for file to be fully written
        time.sleep(0.5)
        
        try:
            metadata = parse_filename(filename)
        except ValueError as e:
            print(f"❌ Parse Error: {e}")
            return
        
        print(f"\n📁 New recording detected:")
        print(f"   File: {filename}")
        print(f"   Path: {file_path}")
        print(f"   Date: {metadata['iso_date']}")
        print(f"   Agent: {metadata['agent_id']}")
        print(f"   Contact: {metadata['contact_number']}")
        print(f"   Account: {metadata['account_type']}")
        
        self.processed_files.add(file_path)
        self.last_processed[filename] = current_time
        
        if self.callback:
            print(f"   🚀 Triggering pipeline...")
            try:
                self.callback(file_path, metadata)
            except Exception as e:
                print(f"   ❌ Pipeline error: {e}")


def start_watcher(folder_path: str, callback: Optional[Callable] = None):
    if not Path(folder_path).exists():
        raise FileNotFoundError(f"Folder not found: {folder_path}")
    
    handler = RecordingsHandler(callback=callback)
    observer = Observer()
    observer.schedule(handler, folder_path, recursive=False)
    observer.start()
    
    print(f"📂 Watching folder: {folder_path}")
    print("🔍 Monitoring for new .mp3 files...")
    print("   Press Ctrl+C to stop\n")
    
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n🛑 Shutting down file watcher...")
        observer.stop()
        observer.join()
        print("✅ File watcher stopped.")