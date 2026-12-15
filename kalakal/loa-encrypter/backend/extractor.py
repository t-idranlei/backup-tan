import re
import fitz
class TextExtractor:
    """Extracts last 4 digits of account number from PDF text"""
    
    def extract_text(self, pdf_bytes: bytes) -> str:
        """Extract all selectable text from PDF"""
        text = ""
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        
        for page in doc:
            text += page.get_text()
            
        doc.close()
        return text
    
    def get_loa_type(self, text: str) -> str | None:
        """Detect LOA Type"""
        
        if re.search(r'Out-patient Letter of Authorization Consultation', text, re.IGNORECASE):
            return "Outpatient"
        
        elif re.search('Laboratory And Procedure Form', text, re.IGNORECASE):
            return "Laboratory"
        else:
            return None
    
    def get_regex_by_loa_type(self, loa_type: str) -> str | None:
        """Return regex pattern based on LOA Type"""
        match loa_type:
            case "Outpatient":
                return r'[^-]*\s*-\s*(\d{16})'
            case "Laboratory":
                return r'Maxicare No:\s*(\d+)'
            case _:
                return None
    def extract_account_number(self, text: str) -> tuple[str | None, str | None]:
        """Extract Account Type based on LOA Type"""
        
        loa_type = self.get_loa_type(text)
        if not loa_type:
            return(None, None)
        
        pattern = self.get_regex_by_loa_type(loa_type)
        
        if not pattern:
            return (loa_type, None)
        
        matches = re.search(pattern, text, re.IGNORECASE)
        
        if not matches:
            return (loa_type, None)
        
        account_number = matches.group(1)
        account_number = re.sub(r'\D','', account_number)
        
        return (loa_type, account_number)
    
    def get_text_preview(self, text: str, length: int = 300) -> str:
        """Get preview of extracted text for debugging"""
        return text[:length] if text else ""