import requests
import time
from app.config import Config

class Summarizer:
    def __init__(self):
        self.ollama_url = Config.OLLAMA_URL
        self.model = Config.OLLAMA_MODEL
        self.is_available = self._check_ollama()
    
    def _check_ollama(self):
        try:
            response = requests.get(f"{self.ollama_url}/api/tags", timeout=2)
            if response.status_code == 200:
                models = response.json().get("models",[])
                model_names = [m.get("name","") for m in models]
                
                if any(self.model in name for name in model_names):
                    print(f"Ollama connected (model: {self.model})")
                    return True
                else:
                    print(f"Model: '{self.model}' not found in Ollama")
                    print(f"   Available models: {', '.join(model_names) if model_names else 'none'}")
                    print(f"    Run: ollama pull {self.model}")
                    return False
            print(f"Ollama returned status {response.status_code}")
            return False
        except requests.ConnectionError:
            print("Ollama not running! Start it with: ollama serve")
            print("Summaries will use fallback method")
            return False
        
        except Exception as e:
            print(f"Ollama check failed:{e}")
            return False
    
    def summarize(self, text):
        if not text or len(text.strip()) < 50:
            return "Not enough text to summarize."
        
        if self.is_available:
            try:
                return self._ollama_summary(text)
            except Exception as e:
                print(f"Ollama summarization failed: {e}")
                return self._simple_summary(text)
        else:
            return self._simple_summary(text)
    
    def _ollama_summary(self, text):
        if len(text) > 3000:
            text = text[:3000] + "..."
        
        prompt = f"""You are a meeting summarizer. Create a concise summary of this meeting transcript.

        Rules:
        - Keep it short (2-3 sentences)
        - Focus on key decisions and action items
        - Be specific, not generic

        Transcript:
        {text}

        Summary:"""
        
        payload = {
            "model": self.model,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": Config.SUMMARIZER_TEMPERATURE,
                "max_tokens": Config.SUMMARIZER_MAX_TOKENS,
            }
        }
        
        timeout = Config.OLLAMA_TIMEOUT
        retries = Config.OLLAMA_RETRIES
        
        for attempt in range(retries + 1):
            try:
                response = requests.post(
                    f"{self.ollama_url}/api/generate",
                    json=payload,
                    timeout=timeout
                )

                if response.status_code == 200:
                    summary = response.json().get("response", "").strip()

                    prefixes = sorted([
                        "Summary of the meeting transcript:",
                        "Here is a concise summary of the meeting transcript:",
                        "Here is a concise summary",
                        "Here is a summary of the meeting transcript:",
                        "Here is a summary",
                        "The transcript summary is:",
                        "of the meeting transcript:",
                        "of the meeting transcript",
                        "Summary:",
                        "In summary,",
                    ], key=len, reverse=True)

                    for prefix in prefixes:
                        if summary.startswith(prefix):
                            summary = summary[len(prefix):].strip()
                            if summary.startswith(":") or summary.startswith("-"):
                                summary = summary[1:].strip()
                            break

                    return summary

                if attempt < retries:
                    print(f"Ollama returned status {response.status_code}, retrying...")
                    time.sleep(2)
                    continue
                raise Exception(f"Ollama returned status {response.status_code}")

            except requests.Timeout:
                if attempt < retries:
                    print(f"Ollama timeout (attempt {attempt+1}/{retries + 1}), retrying...")
                    
                    time.sleep(2)
                    continue
                else:
                    raise Exception(f"Ollama timeout after {retries + 1} attempts")
            
            except Exception as e:
                if attempt < retries:
                    print(f"Ollama Error: {e}, retrying...")
                    time.sleep(2)
                    continue
                else:
                    raise e
        
        return self._simple_summary(text)
                    

    
    def _simple_summary(self, text):
        sentences = text.split('.')
        sentences = [s.strip() for s in sentences if s.strip()]
        
        if len(sentences) >= 2:
            summary = '. '.join(sentences[:2]) + '.'
        else:
            summary = text[:150] +"..."
        
        print(f"Simple summary: {summary}")
        return summary

# Mabilisang Test
if __name__ == "__main__":
    summarizer = Summarizer()
    test_text = "We discussed the project timeline. The deadline is next Friday. We need to complete the documentation by Thursday. Everyone agreed to work overtime."
    summary = summarizer.summarize(test_text)
    print(f"\n✅ Summary: {summary}")
        
        

