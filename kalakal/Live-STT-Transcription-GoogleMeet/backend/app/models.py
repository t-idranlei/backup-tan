from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List

class CreateMeeting(BaseModel):
    title: str = "New Meeting"

class MeetingResponse(BaseModel):
    id: int
    title: str
    start_time: datetime
    end_time: Optional[datetime] = None
    status: str
    
class TranscriptResponse(BaseModel):
    
    id: int
    meeting_id: int
    text: str
    timestamp: datetime

class SummaryResponse(BaseModel):
    
    id: int
    meeting_id: int
    summary: str
    created_at: datetime
    

class DetailedMeetingResponse(BaseModel):
    meeting: MeetingResponse
    transcripts: List[TranscriptResponse]
    summaries: List[SummaryResponse]
    
class TranscriptionResponse(BaseModel):
    
    meeting_id: int
    text: str
    timestamp: datetime
    
class SummarizationResponse(BaseModel):
    
    meeting_id: int
    summary: str
    

