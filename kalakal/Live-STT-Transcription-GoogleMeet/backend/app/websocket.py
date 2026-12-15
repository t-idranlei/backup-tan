import json
import base64
import tempfile
import os
import asyncio
from concurrent.futures import ThreadPoolExecutor
from fastapi import WebSocket, WebSocketDisconnect
from app.transcriber import Transcriber
from app.summarizer import Summarizer
from app.database import Database


executor = ThreadPoolExecutor(max_workers=1)


class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        print(f"Client connected. Total: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
            print(f"Client Disconnected. Total: {len(self.active_connections)}")

    async def send_json(self, websocket: WebSocket, data: dict):
        await websocket.send_json(data)


manager = ConnectionManager()
transcriber = Transcriber()
summarizer = Summarizer()
db = Database()


async def run_transcription(audio_path: str) -> str:
    loop = asyncio.get_running_loop()
    return await loop.run_in_executor(executor, transcriber.transcribe, audio_path)


async def run_summarization(text: str) -> str:
    loop = asyncio.get_running_loop()
    return await loop.run_in_executor(executor, summarizer.summarize, text)


async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    meeting_id = None
    full_transcript = []
    chunk_count = 0

    try:
        data = await websocket.receive_text()
        initial_data = json.loads(data)

        if initial_data.get("action") == "start_meeting":
            title = initial_data.get("title", "Live Meeting")
            meeting_id = db.create_meeting(title)
            await manager.send_json(websocket, {
                "type": "meeting_started",
                "meeting_id": meeting_id,
                "message": f"Meeting {meeting_id} started"
            })
            print(f"Meeting: {meeting_id} started via WebSocket")
        else:
            await manager.send_json(websocket, {
                "type": "error",
                "message": "First message must be 'start_meeting'"
            })
            return

        while True:
            data = await websocket.receive_text()
            audio_data = json.loads(data)

            if audio_data.get("action") == "audio_chunk":
                audio_b64 = audio_data.get("audio", "")
                if not audio_b64:
                    continue

                audio_bytes = base64.b64decode(audio_b64)

                with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
                    tmp.write(audio_bytes)
                    tmp_path = tmp.name

                try:
                    text = await run_transcription(tmp_path)

                    if text:
                        chunk_count += 1
                        full_transcript.append(text)

                        if meeting_id:
                            db.save_transcript(meeting_id, text)

                        await manager.send_json(websocket, {
                            "type": "transcript",
                            "text": text,
                            "chunk": chunk_count,
                            "meeting_id": meeting_id
                        })

                        if chunk_count % 3 == 0 and len(full_transcript) >= 3:
                            combined = " ".join(full_transcript[-6:])
                            summary = await run_summarization(combined)

                            if summary and meeting_id:
                                db.save_summary(meeting_id, summary)
                                await manager.send_json(websocket, {
                                    "type": "summary",
                                    "summary": summary,
                                    "chunk": chunk_count,
                                    "meeting_id": meeting_id
                                })
                    else:
                        await manager.send_json(websocket, {
                            "type": "no_speech",
                            "chunk": chunk_count + 1,
                            "meeting_id": meeting_id,
                            "message": "No speech detected"
                        })

                except Exception as e:
                    await manager.send_json(websocket, {
                        "type": "error",
                        "message": f"Transcription failed: {str(e)}"
                    })

                finally:
                    if os.path.exists(tmp_path):
                        os.remove(tmp_path)

            elif audio_data.get("action") == "end_meeting":
                final_summary = None
                if full_transcript and meeting_id:
                    full_text = " ".join(full_transcript)
                    final_summary = await run_summarization(full_text)

                    if final_summary:
                        db.save_summary(meeting_id, final_summary)

                    db.end_meeting(meeting_id)

                    await manager.send_json(websocket, {
                        "type": "meeting_ended",
                        "meeting_id": meeting_id,
                        "summary": final_summary,
                        "total_chunks": chunk_count
                    })
                elif meeting_id:
                    db.end_meeting(meeting_id)
                    await manager.send_json(websocket, {
                        "type": "meeting_ended",
                        "meeting_id": meeting_id,
                        "summary": None,
                        "total_chunks": chunk_count
                    })
                break

    except WebSocketDisconnect:
        if meeting_id:
            db.end_meeting(meeting_id)
            print(f"Meeting {meeting_id} ended (disconnected)")

    except Exception as e:
        print(f"WebSocket error: {e}")
    try:
        # ✅ Only send if the connection is still open
        if websocket.client_state.name != "DISCONNECTED":
            await manager.send_json(websocket, {
                "type": "error",
                "message": str(e)
            })
    except:
        pass  # Connection already closed, ignore

    finally:
        # ✅ Clean up temp files properly
        if 'tmp_path' in locals() and os.path.exists(tmp_path):
            os.remove(tmp_path)