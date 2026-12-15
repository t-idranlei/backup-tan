from backend.extractor import TextExtractor

extractor = TextExtractor()

sample_text = """
Patient Information
Name of Patient: Juan Dela Cruz - 1234567890
Date of Birth: 01/15/1990
Address: 123 Main St
"""

_, last4 = extractor.extract_last4_account(sample_text)
print(f"Extracted last 4: {last4}") #should output last 4 digits
