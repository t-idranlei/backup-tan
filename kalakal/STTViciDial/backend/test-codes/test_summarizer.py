from summarizer import CollectionsSummarizer
import time

transcript = """Collections Agent Verification and Information Update Script

Agent: Good day. Thank you for contacting ABC Collections. My name is [Agent Name], Agent ID 123456. May I have your full name, please?

Customer/Company: This is Juan Dela Cruz from XYZ Trading.

Agent: Thank you. For account verification and record updating, may I have your complete address?

Customer/Company: 123 Mabini Street, Barangay San Isidro, Makati City, Metro Manila, 1200.

Agent: Thank you. May I confirm your province and state?

Customer/Company: Metro Manila.

Agent: Noted. May I have your contact number and alternate contact number?

Customer/Company: My mobile number is 09123456789. I don't have an alternate number.

Agent: Thank you. May I have your email address?

Customer/Company: juandelacruz@example.com.

Agent: Thank you. For documentation purposes, may I know your gender?

Customer/Company: Male.

Agent: Thank you. Do you have any comments or concerns regarding your account?

Customer/Company: None at the moment.

Agent: Noted. I have successfully updated your information. Thank you for your time. Have a great day.

Customer/Company: Thank you. Goodbye."""

summarizer = CollectionsSummarizer(timeout=120)

print("Sending to Ollama...")
start = time.time()
result = summarizer.summarize(transcript)
duration = round(time.time() - start, 2)

print(f"\nCompleted in {duration}s\n")
print(result)