"""
Database Layer - SQLite for local storage
"""

import sqlite3
from datetime import datetime
from app.config import Config


class Database:
    
    def __init__(self):
        self.db_path = Config.DATABASE_PATH
        self._create_tables()
    
    def _connect(self):
        return sqlite3.connect(self.db_path)
    
    def _create_tables(self):
        conn = self._connect()
        cursor = conn.cursor()
        
        
        # Meetings Table
        cursor.execute("""
                CREATE TABLE IF NOT EXISTS meetings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT,
                start_time DATETIME,
                end_time DATETIME,
                status TEXT DEFAULT 'active',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )""")
        
        # Transcripts Table
        cursor.execute("""
                       CREATE TABLE IF NOT EXISTS transcripts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                meeting_id INTEGER,
                text TEXT,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
            )
            """)
        
        #Summaries Table
        cursor.execute("""
                       CREATE TABLE IF NOT EXISTS summaries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                meeting_id INTEGER,
                summary TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
            )
            """)
        
        conn.commit()
        conn.close()
        print("Database Ready!!!")
        
    def create_meeting(self, title="New Meeting"):
        conn = self._connect()
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO meetings (title, start_time, status) VALUES (?, ?, ?)",
            (title, datetime.now(), 'active')
        )
        meeting_id = cursor.lastrowid
        conn.commit()
        conn.close()
        print(f"Meeting Created!! (ID:{meeting_id})")
        return meeting_id
    
    def save_transcript(self, meeting_id, text):
        if not text or len(text.strip()) < 2:
            return
        
        conn = self._connect()
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO transcripts (meeting_id, text) VALUES (?, ?)",
            (meeting_id, text.strip())
        )
        conn.commit()
        conn.close()
        print(f"Transcript Saved (Meeting {meeting_id})")
        
    def save_summary(self, meeting_id, summary):
        if not summary or len(summary.strip()) < 5:
            return
        
        conn = self._connect()
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO summaries (meeting_id, summary) VALUES (?, ?)",
            (meeting_id, summary.strip())
        )
        conn.commit()
        conn.close()
        print(f"Summary Saved (meeting: {meeting_id})")
    
    def end_meeting(self, meeting_id):
        conn = self._connect()
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE meetings SET end_time = ?, status = ? WHERE id = ?",
            (datetime.now(), 'completed', meeting_id)
        )
        conn.commit()
        conn.close()
        print(f"Meeting{meeting_id} ended")
        
    def get_meeting(self, meeting_id):
        conn = self._connect()
        cursor = conn.cursor()
        
        # Get Meeting info
        cursor.execute(
            "SELECT * FROM meetings WHERE id = ?", (meeting_id,)
        )
        meeting = cursor.fetchone()
        
        # Get Transcripts
        cursor.execute(
            "SELECT * FROM transcripts WHERE meeting_id = ? ORDER BY timestamp", (meeting_id,)
        )
        transcripts = cursor.fetchall()
        
        # Get Summary
        cursor.execute(
            "SELECT * FROM summaries WHERE meeting_id = ? ORDER BY created_at", (meeting_id,)   
        )
        summaries = cursor.fetchall()
        
        conn.close()
        
        return{
            "meeting": meeting,
            "transcripts": transcripts,
            "summaries": summaries
        }
    
    def get_all_meetings(self):
        conn = self._connect()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM meetings ORDER BY start_time DESC")
        meetings = cursor.fetchall()
        conn.close()
        return meetings
    
    def delete_meeting(self, meeting_id):
        conn = self._connect()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM meetings WHERE id = ?", (meeting_id,))
        conn.commit()
        conn.close()
        print(f"Meeting {meeting_id} deleted")
        

# Quick Test

if __name__ == "__main__":
    db = Database()
    print(" Database test passed")
    
    #Test Meeting Creation
    meeting_id = db.create_meeting("Test Meeting")
    db.save_transcript(meeting_id, "Hello World, Test Meeting")
    db.save_summary(meeting_id, "Test Summary")
    db.end_meeting(meeting_id)
    
    meetings = db.get_all_meetings()
    print(f"Total meetings: {len(meetings)}")
    
    