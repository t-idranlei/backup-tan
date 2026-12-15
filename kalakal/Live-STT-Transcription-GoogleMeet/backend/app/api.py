from fastapi import APIRouter, HTTPException
from typing import List
from datetime import datetime

from app.models import(
    CreateMeeting,
    MeetingResponse,
    DetailedMeetingResponse,
    TranscriptResponse,
    SummaryResponse,
    TranscriptionResponse,
    SummarizationResponse
) 

from app.database import Database
from app.recorder import Recorder
from app.transcriber import Transcriber
from app.summarizer import Summarizer

router = APIRouter(prefix="/api", tags=["meetings"])

db = Database()
recorder = Recorder()
transcriber = Transcriber()
summarizer = Summarizer()

# ============================================================
# MEETING ENDPOINTS
# ============================================================

@router.post("/meetings/start", response_model=MeetingResponse)
async def start_meeting(meeting: CreateMeeting):
    meeting_id = db.create_meeting(meeting.title)
    data = db.get_meeting(meeting_id)
    
    if not data["meeting"]:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    m = data["meeting"]
    return MeetingResponse(
        id=m[0],
        title=m[1],
        start_time=datetime.fromisoformat(m[2]) if isinstance(m[2], str) else m[2],
        end_time=datetime.fromisoformat(m[3]) if m[3] and isinstance(m[3], str) else m[3],
        status=m[4]
    )

@router.post("/meetings/{meeting_id}/end")
async def end_meeting(meeting_id: int):
    data = db.get_meeting(meeting_id)
    
    if not data["meeting"]:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    db.end_meeting(meeting_id)
    return {
        "status": "success",
        "message": f"Meeting {meeting_id} ended"
    }

@router.get("/meetings", response_model=List[MeetingResponse])
async def get_meetings():
    meetings = db.get_all_meetings()
    return [
        MeetingResponse(
            id=m[0],
            title=m[1],
            start_time=datetime.fromisoformat(m[2]) if isinstance(m[2], str) else m[2],
            end_time=datetime.fromisoformat(m[3]) if m[3] and isinstance(m[3], str) else m[3],
            status=m[4]
        )
        for m in meetings
    ]

@router.get("/meetings/{meeting_id}", response_model=DetailedMeetingResponse)
async def get_meeting_detail(meeting_id: int):
    data = db.get_meeting(meeting_id)
    
    if not data["meeting"]:
        raise HTTPException(status_code=404, detail="Meeting not found")
    m = data["meeting"]
    
    meeting = MeetingResponse(
         id=m[0],
        title=m[1],
        start_time=datetime.fromisoformat(m[2]) if isinstance(m[2], str) else m[2],
        end_time=datetime.fromisoformat(m[3]) if m[3] and isinstance(m[3], str) else m[3],
        status=m[4]
    )
    
    transcripts = [
        TranscriptResponse(
            id=t[0],
            meeting_id=t[1],
            text=t[2],
            timestamp=datetime.fromisoformat(t[3]) if isinstance(t[3], str) else t[3]
        )
        for t in data["transcripts"]
    ]
    
    summaries = [
        SummaryResponse(
            id=s[0],
            meeting_id=s[1],
            summary=s[2],
            created_at=datetime.fromisoformat(s[3]) if isinstance(s[3], str) else s[3]
        )
        for s in data["summaries"]
    ]
    
    return DetailedMeetingResponse(
        meeting = meeting,
        transcripts = transcripts,
        summaries = summaries
    )
    
# ============================================================
# TRANSCRIPTION ENDPOINTS
# ============================================================

@router.post("/meetings/{meeting_id}/transcribe", response_model=TranscriptionResponse)
async def transcribe_audio(meeting_id: int):
    data = db.get_meeting(meeting_id)
    if not data["meeting"]:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    audio_file = recorder.record_and_save()
    text = transcriber.transcribe(audio_file)
    
    if text:
        db.save_transcript(meeting_id, text)
        return TranscriptionResponse(
            meeting_id=meeting_id,
            text=text,
            timestamp=datetime.now()
        )
    else:
        return TranscriptionResponse(
            meeting_id=meeting_id,
            text="No speech detected",
            timestamp=datetime.now()
        )

@router.get("/meetings/{meeting_id}/transcript")
async def get_transcripts(meeting_id: int):
    data = db.get_meeting(meeting_id)
    
    if not data["meeting"]:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    return{
        "meeting_id": meeting_id,
        "transcripts": [
            {
                "id": t[0],
                "text": t[2],
                "timestamp": datetime.fromisoformat(t[3]) if isinstance(t[3], str) else t[3]
            }
            for t in data["transcripts"]
        ]
    }


# ============================================================
# SUMMARIZATION ENDPOINTS
# ============================================================
@router.post("/meetings/{meeting_id}/summarize", response_model= SummarizationResponse)
async def create_summaries(meeting_id: int, ):
    data = db.get_meeting(meeting_id)
    
    if not data["meeting"]:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    all_text = " ".join([t[2] for t in data["transcripts"]])
    
    if not all_text:
        raise HTTPException(status_code=400, detail="No transcripts found in this meeting")
    
    summary = summarizer.summarize(all_text)
    
    if summary:
        db.save_summary(meeting_id, summary)
        return SummarizationResponse(
            meeting_id=meeting_id,
            summary=summary
        )
    else:
        raise HTTPException(status_code=500, detail="Failed to generate summary")
    
@router.get("/meetings/{meeting_id}/summary")
async def get_summary(meeting_id: int):
    
    data = db.get_meeting(meeting_id)
    
    if not data["meeting"]:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    if data["summaries"]:
        latest = data["summaries"][-1]
        return{
            "meeting_id": meeting_id,
            "summary": latest[2],
            "created_at": datetime.fromisoformat(latest[3]) if isinstance(latest[3], str) else latest[3]
        }
    else:
        return{
            "meeting_id": meeting_id,
            "summary": None,
            "message": "No summary available"
        }        
