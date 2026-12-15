from stt_service import load_model, transcribe
from file_watcher import start_watcher
from pathlib import Path
from summarizer import CollectionsSummarizer
import json
import os
import re
import requests
import time
from datetime import datetime

# ── Constants ────────────────────────────────────────────────────────────────

TEST_WATCH_FOLDER = "test-sounds"
WATCH_FOLDER = "recordings"
TEST_OUTPUT_FOLDER = "test-json-result"
OUTPUT_FOLDER = "result"
RECORDINGS_URL = "https://equiservevici2.equicomservices.com/RECORDINGS/MP3/MYHEALTH/"
PROCESSED_TRACKER = "processed_files.json"
CHECK_INTERVAL = 30  # seconds
ACCOUNT_FILTER = "MaxicareCollections"

# ── TAGALOG TRANSCRIPT DICTIONARY ──────────────────────────────────────────────────────

TAGALOG_FIXES = {
    "uloot": "ulit",
    "ulootin": "ulitin",
    "for teen": "fourteen",
    "for ty": "forty",
    "fiveteen": "fifteen",
    
    "po": "po",
    "opo": "opo",
    "oo": "oo",
    "hindi": "hindi",
    "sige": "sige",
    "tama": "tama",
    "mali": "mali",
    "intindi": "intindi",
}

def fix_commont_vague_tagalog_talks(text: str) -> str:
    for wrong, correct in TAGALOG_FIXES.items():
        text = text.replace(wrong, correct)
    return text

# ── Helper Functions ─────────────────────────────────────────────────────────

def extract_agent_name(transcript: str) -> str:
    transcript = transcript.strip()
    
    # ── Name pattern: first word only (no spaces) ────────────────────────
    # This ensures we only capture the first name
    name_pattern = r"([A-Za-zÑñÁáÉéÍíÓóÚú]+)"
    
    patterns = [
        # ── English patterns ──────────────────────────────────────────────
        rf"(?:this is|this is agent)\s+{name_pattern}",
        rf"I['\u2019]?m\s+{name_pattern}",
        rf"my name is\s+{name_pattern}",
        rf"{name_pattern}\s+speaking",
        rf"{name_pattern}\s+from\s+",
        rf"good (?:morning|afternoon|evening),?\s+(?:this is|i'?m)\s+{name_pattern}",
        
        # ── Tagalog patterns ──────────────────────────────────────────────
        rf"si\s+{name_pattern}\s+po\s+(?:uli\s+)?ito",
        rf"si\s+{name_pattern}\s+po",
        rf"si\s+{name_pattern}\s+ito",
        rf"ako\s+po\s+si\s+{name_pattern}",
        rf"ako\s+si\s+{name_pattern}",
        rf"ako\s+po\s+ito\s+si\s+{name_pattern}",
        rf"ito\s+po\s+si\s+{name_pattern}",
        rf"ito\s+si\s+{name_pattern}",
    ]
    
    for pattern in patterns:
        match = re.search(pattern, transcript, re.IGNORECASE)
        if match:
            return match.group(1).strip()
    
    return "UNKNOWN"
    


def inherit_metadata_from_filename(filename: str) -> dict:
    name = filename.replace(".mp3", "")
    
    patterns = [
        r"^(\d{8})-(\d+)_(.+?)_(\d+)_([A-Z]+)-all$",
        r"^(\d{8})-(.+?)_(\d+)_([A-Z]+)-all$"
    ]
    
    for pattern in patterns:
        match = re.match(pattern, name)
        if match:
            groups = match.groups()
            if len(groups) == 5:
                iso_date, time_part, agent_id, contact_number, account_type = groups
                return {
                    "iso_date": iso_date,
                    "time": time_part,
                    "agent_id": agent_id,
                    "contact_number": contact_number,
                    "account_type": account_type,
                    "filename": filename
                }
            elif len(groups) == 4:
                iso_date, agent_id, contact_number, account_type = groups
                return {
                    "iso_date": iso_date,
                    "time": time_part,
                    "agent_id": agent_id,
                    "contact_number": contact_number,
                    "account_type": account_type,
                    "filename": filename
                }
    
    raise ValueError(f"Filename not recognized: {filename}")


# ── File Processing ──────────────────────────────────────────────────────────

def download_recording(filename: str, base_url: str = None) -> str:
    url = base_url or RECORDINGS_URL
    file_url = f"{url.rstrip('/')}/{filename}"
    local_path = Path(WATCH_FOLDER) / filename
    local_path.parent.mkdir(parents=True, exist_ok=True)
    
    print(f"Downloading: {filename}")
    print(f"From: {file_url}")
    
    try:
        response = requests.get(file_url, stream=True, timeout=30)
        response.raise_for_status()
        
        total_size = int(response.headers.get('content-length', 0))
        
        with open(local_path, "wb") as f:
            downloaded = 0
            for chunk in response.iter_content(chunk_size=8192):
                if chunk:
                    f.write(chunk)
                    downloaded += len(chunk)
                    if total_size > 0:
                        progress = (downloaded / total_size) * 100
                        print(f"   📊 Progress: {progress:.1f}%", end="\r")
        
        print(f"\n ✅ Downloaded to: {local_path}")
        return str(local_path)
    
    except requests.exceptions.RequestException as e:
        print(f"\n ❌ Download Failed: {e}")
        raise


def run_pipeline(file_path: str, metadata: dict, asr_pipeline, summarizer) -> dict:
    transcript = transcribe(
        model=asr_pipeline,
        audio_path=file_path,
        language="tl"
    )
    
    if not transcript or transcript.strip() == "":
        print("No speech detected in audio file.")
        return {
            "iso_date": metadata.get("iso_date"),
            "agent_id": metadata.get("agent_id"),
            "contact_number": metadata.get("contact_number"),
            "account_type": metadata.get("account_type"),
            "transcript": None,
            "remarks": None,
            "call_outcome": "No Transcript",
            "next_action": "Review call recording for details.",
            "status": "Uncontacted",
            "processed_at": datetime.now().isoformat()
        }
    
    print(f"Generating AI Summary...")
    print(f"Character Length: {len(transcript)}")
    
    summary_text = summarizer.summarize(transcript)
    
    remarks = ""
    for line in summary_text.split("\n"):
        if line.startswith("Remarks:"):
            remarks = line.replace("Remarks:", "").strip()
            break
    
    if not remarks:
        remarks = summary_text.strip()
    
    print(f"   Summary generated")
    print(f"   Remarks: {remarks}")
    
    uncontacted_keywords = ["unable to establish contact", "no information shared", "no response", "failed", "NO_RESPONSE_DETECTED", "voicemail"]
    
    if any(keyword in remarks for keyword in uncontacted_keywords):
        call_outcome = "One-Sided Call"
        status = "Uncontacted"
    else:
        call_outcome = "Completed"
        status = "Contacted"
    
    iso_date = metadata.get("iso_date", "00000000")
    agent_name = extract_agent_name(transcript)
    full_line = f"{iso_date}-{remarks}-{agent_name}"
    
    return {
        "iso_date": metadata.get("iso_date"),
        "agent_id": metadata.get("agent_id"),
        "contact_number": metadata.get("contact_number"),
        "account_type": metadata.get("account_type"),
        "call_outcome": call_outcome,
        "remarks": remarks,
        "full_line": full_line,
        "next_action": "",
        "status": status,
        "processed_at": datetime.now().isoformat()
    }


def on_file_detected(file_path: str, metadata: dict):
    is_url = file_path.startswith(("http://", "https://"))
    
    if is_url:
        print(f"   🌐 Detected web URL: {file_path}")
        filename = file_path.split("/")[-1]
        if not filename.endswith(".mp3"):
            filename = metadata.get("filename", "unknown.mp3")
        
        try:
            local_path = download_recording(filename)
            file_path = local_path
            print(f"   📁 Using downloaded file: {file_path}")
        except Exception as e:
            print(f"   ❌ Download failed: {e}")
            return None
    else:
        print(f"   📁 Using local file: {file_path}")
    
    print(f"   🔄 Processing: {Path(file_path).name}")
    
    result = run_pipeline(
        file_path=file_path,
        metadata=metadata,
        asr_pipeline=asr_pipeline,
        summarizer=summarizer
    )
    
    Path(OUTPUT_FOLDER).mkdir(parents=True, exist_ok=True)
    base_name = os.path.splitext(Path(file_path).name)[0]
    output_file = Path(OUTPUT_FOLDER) / f"{base_name}_result.json"
    
    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2, ensure_ascii=False)
    
    print(f"   💾 Result saved to: {output_file}")
    print(f"   📋 Status: {result.get('status')}")
    
    if is_url:
        try:
            Path(file_path).unlink()
            print(f"   🗑️ Deleted temporary file: {Path(file_path).name}")
        except Exception as e:
            print(f"   ⚠️ Could not delete temp file: {e}")
    
    return result


# ── Processed Files Tracker ──────────────────────────────────────────────────

def load_processed_files():
    """Load processed files and last timestamp from JSON."""
    if Path(PROCESSED_TRACKER).exists():
        with open(PROCESSED_TRACKER, "r") as f:
            data = json.load(f)
            # Handle both formats
            if isinstance(data, dict):
                return set(data.get("files", [])), data.get("last_timestamp", "00000000_000000")
            else:
                # Old format (just a list) — convert to new format
                return set(data), "00000000_000000"
    return set(), "00000000_000000"


def save_processed_files(processed: set, last_timestamp: str):
    """Save processed files and last timestamp to JSON."""
    with open(PROCESSED_TRACKER, "w") as f:
        json.dump({
            "files": list(processed),
            "last_timestamp": last_timestamp
        }, f, indent=2)


# ── URL File Lister ──────────────────────────────────────────────────────────

def get_file_list_from_url(url: str) -> list:
    try:
        response = requests.get(url, timeout=30)
        response.raise_for_status()
        mp3_files = re.findall(r'([\w\-]+\.mp3)', response.text)
        if not mp3_files:
            mp3_files = re.findall(r'([a-zA-Z0-9_\-\.]+\.mp3)', response.text)
        return list(set(mp3_files))
    except Exception as e:
        print(f"❌ Failed to get file list: {e}")
        return []

def extract_datetime(filename: str) -> str:
    """Extract YYYYMMDD + HHMMSS from filename for sorting."""
    
    
    # Pattern: YYYYMMDD-HHMMSS (e.g., 20260702-143000)
    match = re.search(r'(\d{8})-(\d{6})', filename)
    if match:
        return match.group(1) + match.group(2)  # "20260702143000"
    # Fallback: try just date
    match = re.search(r'(\d{8})', filename)
    if match:
        return match.group(1) + "000000"
    return "00000000000000"



def check_and_process_account():
    print("\n🔄 Starting automatic URL checker...")
    print(f"📁 Tracking processed files in: {PROCESSED_TRACKER}")
    print(f"🔍 Checking URL: {RECORDINGS_URL}")
    print(f"⏱️  Checking every {CHECK_INTERVAL} seconds...")
    print("   Press Ctrl+C to stop\n")

    processed, last_timestamp = load_processed_files()
    print(f"📊 Already processed: {len(processed)} files\n")

    try:
        while True:
            available_files = get_file_list_from_url(RECORDINGS_URL)

            if not available_files:
                print("⏳ No .mp3 files found. Waiting...")
                time.sleep(CHECK_INTERVAL)
                continue

            # ── Filter (optional) ──────────────────────────────────────────
            filtered_files = available_files

            if not filtered_files:
                print(f"⏳ No {'matching files' if ACCOUNT_FILTER else 'files'} found. Waiting...")
                time.sleep(CHECK_INTERVAL)
                continue

            # ── Sort by date + time ────────────────────────────────────────
            filtered_files.sort(key=extract_datetime, reverse=True)
            
            print("📊 First 5 files (newest first):")
            for i, f in enumerate(filtered_files[:5]):
                dt = extract_datetime(f)
            print(f"   {i+1}. {f} → {dt}")
            
            if filtered_files:
                test_file = filtered_files[0]
                dt = extract_datetime(test_file)
                print(f"🔍 Latest file: {test_file}")
                print(f"🔍 Extracted datetime: {dt}")
            
            

            print(f"📊 Found {len(filtered_files)} file(s)")
            print(f"   Latest: {filtered_files[0]}")

            # ── Find ALL unprocessed files ──────────────────────────────────
            unprocessed_files = [f for f in filtered_files if f not in processed]

            if not unprocessed_files:
                print(f"⏳ No new files. Latest: {filtered_files[0]}")
                time.sleep(CHECK_INTERVAL)
                continue

            print(f"📊 Found {len(unprocessed_files)} new file(s)")

            # ── Process each unprocessed file ──────────────────────────────
            for filename in unprocessed_files:
                print(f"\n📁 Processing: {filename}")

                try:
                    local_path = download_recording(filename)
                except Exception as e:
                    print(f"❌ Download failed: {e}")
                    continue

                try:
                    metadata = inherit_metadata_from_filename(filename)
                except ValueError as e:
                    print(f"⚠️ Skipping {filename}: {e}")
                    try:
                        Path(local_path).unlink()
                    except:
                        pass
                    continue

                result = run_pipeline(
                    file_path=local_path,
                    metadata=metadata,
                    asr_pipeline=asr_pipeline,
                    summarizer=summarizer
                )

                Path(OUTPUT_FOLDER).mkdir(parents=True, exist_ok=True)
                output_file = Path(OUTPUT_FOLDER) / f"{metadata['iso_date']}_{metadata['time']}_{metadata['agent_id']}_{metadata['contact_number']}_{metadata['account_type']}_result.json"

                with open(output_file, "w", encoding="utf-8") as f:
                    json.dump(result, f, indent=2, ensure_ascii=False)

                print(f"   💾 Result saved to: {output_file}")
                print(f"   📋 Status: {result.get('status')}")

                # ── Purge ───────────────────────────────────────────────────
                try:
                    Path(local_path).unlink()
                    print(f"   🗑️ Deleted local file: {Path(local_path).name}")
                except Exception as e:
                    print(f"   ⚠️ Could not delete file: {e}")

                # ── Update tracker ──────────────────────────────────────────
                processed.add(filename)
                last_timestamp = extract_datetime(filename)
                save_processed_files(processed, last_timestamp)
                print(f"   ✅ Tracked: {filename}")

            time.sleep(CHECK_INTERVAL)

    except KeyboardInterrupt:
        print("\n👋 Stopping automatic URL checker...")
        save_processed_files(processed, last_timestamp)
        print("✅ Done.")


# ── Main Entry Point ─────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("=" * 60)
    print("STT PIPELINE - POST CALL PROCESSING")
    print("=" * 60)
    print()
    
    print("Loading STT Model...")
    asr_pipeline = load_model()
    print("    ✅ Model Loaded\n")
    
    print("Initializing AI Summarizer...")
    summarizer = CollectionsSummarizer()
    print("  ✅ Summarizer Ready\n")
    
    Path(TEST_WATCH_FOLDER).mkdir(parents=True, exist_ok=True)
    Path(TEST_OUTPUT_FOLDER).mkdir(parents=True, exist_ok=True)
    
    try:
        check_and_process_account()
    except KeyboardInterrupt:
        print("\n👋 Shutting down pipeline...")