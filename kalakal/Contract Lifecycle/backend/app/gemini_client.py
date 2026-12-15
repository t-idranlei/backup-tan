from google import genai
import json
from app.config import GEMINI_API_KEY

client = genai.Client(api_key=GEMINI_API_KEY)

def extract_contract_data(text: str):
    
    prompt = f"""
    Extract the following from this contract and return ONLY valid JSON.
    
    Required fields:
    - contracting_party: string (the company or person signing)
    - counterparty: string (the other party)
    - effective_date: string in YYYY-MM-DD format (or null if not found)
    - expiration_date: string in YYYY-MM-DD format (or null if not found)
    - renewal_notice_days: integer (number of days, or 30 if not found)
    - auto_renew: boolean (true if auto-renew, false if not)
    - contract_value: number (total value, or null if not found)
    - summary: string (2-3 sentence summary)
    
    Contract text:
    {text[:5000]}
    """
    
    response = client.models.generate_content(
        model = "gemini-2.5-flash",
        contents = prompt
    )
    
    raw = response.text
    
    if "```json" in raw:
        raw = raw.split("```json")[1].split("```")[0]
    elif "```" in raw:
        raw = raw.split("````")[1].split("```")[0]
    
    return json.loads(raw.strip())