# ── AI SUMMARIZER SERVICE ─────────────────────────────────────────────────────
# Sends call transcripts to a local Ollama (LLaMA 3) instance and returns
# a structured call summary for the Remarks field.
#
# Placeholder template (for testing only — to be replaced with the
# official template once provided by the team):
#   Call Outcome: ...
#   Summary: ...
#   Next Action: ...
# ─────────────────────────────────────────────────────────────────────────────

import requests

# ── Constants ────────────────────────────────────────────────────────────────
OLLAMA_URL = "http://localhost:11434/api/chat"
MODEL_NAME = "llama3"
SYSTEM_PROMPT = """You are an AI assistant for a collections team. Your job is to summarize outbound collection calls.

You will receive a transcript of a call between a collections agent/broker and a customer/company representative.

Your task is to analyze the transcript and generate a **Remarks** string (1 sentence MAX) that summarizes the call.

Guidelines:
1. Remarks must be 1 sentence MAX.
2. ONLY use "NO_RESPONSE_DETECTED" if the customer NEVER responded (no greeting, no acknowledgment, no engagement at all).
3. If the customer responded — even if out-of-scope (wrong number, not interested, unrelated topic) — DO NOT use "NO_RESPONSE_DETECTED". Summarize the actual response.
4. Summarize the key points naturally.

Format your response EXACTLY as:
Remarks: [1 sentence summary]

Do not add extra text, explanations, or bullet points. Return ONLY the Remarks line."""

# ── Summarizer ────────────────────────────────────────────────────────────────
class CollectionsSummarizer:
    
    def __init__(
        self, 
        model: str = MODEL_NAME,
        ollama_url: str = OLLAMA_URL,
        temperature: float = 0.1,
        timeout: int = 600
    ):
        self.model = model
        self.ollama_url = ollama_url
        self.temperature = temperature
        self.timeout = timeout
    
    def summarize(self, transcript: str) -> str:
        if not transcript or transcript.strip() == "":
            return """Call Outcome: No Transcript
Summary: No audio content to summarize.
Next Action: Review call recording for details."""
            
        # Truncate transcript if too long 
        transcript = self._truncate_transcript(transcript)
        
        # Build Prompt
        prompt = f"""{self._get_user_prompt(transcript)}"""
        
        # Call Ollama
        raw_response = self._call_ollama(prompt)
        
        return raw_response
    
    def _truncate_transcript(self, transcript: str, max_chars: int = 2750) -> str:
        if len(transcript) <= max_chars:
            return transcript
        
        truncated = transcript[:max_chars]
        
        sentece_endings = ['. ', '? ', '! ', '.\n', '?\n', '!\n']
        last_sentence_end = -1 
        
        for ending in sentece_endings:
            pos = truncated.rfind(ending)
            if pos > last_sentence_end:
                last_sentence_end = pos
        
        if last_sentence_end > max_chars - 500:
            return truncated[:last_sentence_end + 1] + "\n\n[Transcript truncated to fit context window.]"
        
        #fallback
        else:
            return truncated + "\n\n[Transcript truncated to fit context window.]"
        
    def _get_user_prompt(self, transcript: str) -> str:
        return f"""Please Summarize the following call transcript: 
    
    {transcript}"""
    
    def _call_ollama(self, prompt: str) -> str:
        
        messages = [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt}
            ]
        
        payload = {
            "model": self.model,
            "messages": messages,
            "temperature": self.temperature,
            "stream": False
        }
        
        try:
            response = requests.post(self.ollama_url, json=payload, timeout=self.timeout)
            response.raise_for_status()
            data = response.json()
            return data.get("message",{}).get("content","")
        
        except requests.exceptions.Timeout:
            print("Summarizer timed out, attempting with shorter transcript...")
            
            truncated_prompt = prompt[:10000]+"...[Truncated due to timeout]"
            
            truncated_messages = [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": truncated_prompt}
            ]
            
            truncated_payload = {
            "model": self.model,
            "messages": messages,
            "temperature": self.temperature,
            "stream": False
            }
            
            try:
                response = requests.post(self.ollama_url, json=truncated_payload, timeout=60)
                
                response.raise_for_status()
                data = response.json()
                
                summary = data.get("message",{}).get("content","")
                
                return summary + "[Truncated due to Timeout]"
            
            except:
                return """Call Outcome: System Error
Summary: Summarization timed out even with shorter transcript.
Next Action: Consider reducing transcript length further or using a faster model."""

        except requests.exceptions.ConnectionError:
            return """Call Outcome: System Error
Summary: Unable to connect to summarization service. Please ensure Ollama is running.
Next Action: Start Ollama service and retry."""

        except Exception as e:
            return f"""Call Outcome: System Error
Summary: Failed to generate summary: {str(e)}
Next Action: Check system logs and retry."""
                
            
        