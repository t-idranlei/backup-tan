# test_hybrid.py
import sys
sys.path.append('.')
from main import on_file_detected

# Test metadata
metadata = {
    "iso_date": "20260622",
    "agent_id": "123456",
    "contact_number": "09123456789",
    "account_type": "TESTCALL copy"
}

print("=" * 60)
print("TESTING HYBRID FUNCTION")
print("=" * 60)

# Test 1: Local file (if exists)
try:
    print("\n📁 Test 1: Local file")
    on_file_detected("test-sounds/20260622-123456-09123456789-TESTCALL copy.mp3", metadata)
except FileNotFoundError:
    print("   ⚠️ Local file not found — skipping test 1")

# Test 2: Web URL (uncomment to test)
# print("\n🌐 Test 2: Web URL")
# on_file_detected(
#     "https://equiservevici2.equicomservices.com/RECORDINGS/MP3/?C=M;O=A20260623-025200_3003_0285484700_EQBCS-all.mp3",
#     metadata
# )