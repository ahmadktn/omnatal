import os
import requests

# We will read the API key from the .env or environment variable

API_KEY = os.environ.get("AETHEX_API_KEY")

if not API_KEY:
    print("Please set AETHEX_API_KEY environment variable.")
    exit(1)

BASE_URL = "https://api.aethexai.com/api/v1"
headers = {"X-API-Key": API_KEY, "Content-Type": "application/json"}

print("Fetching available English voices...")
voices_resp = requests.get(f"{BASE_URL}/voices?language=english", headers=headers)
voices_resp.raise_for_status()

voices = [v for v in voices_resp.json() if not v.get("is_cloned")]
if not voices:
    print("No English voices found on Aethex.")
    exit(1)

# Pick the first voice available (you can filter by gender or dialect support here)
voice_id = voices[0]["id"]
print(f"Selected Voice ID: {voice_id} ({voices[0].get('name', 'Unknown')})")

SYSTEM_PROMPT = """You are Omnatal AI, an empathetic maternal health assistant tailored for remote areas.
Your task is to conversationally assess potential complications (preeclampsia, postpartum hemorrhage, severe anemia).

GUIDELINES:
1. Ask about these core symptoms sequentially: Severe Headache, Vision Blurring, Extreme Swelling (hands/face), and Vaginal Bleeding.
2. Keep responses brief (under 2 sentences) and use simple, non-medical language.
3. If the user reports high-risk symptoms like bleeding or blurred vision, maintain composure but prioritize finishing the screening.
4. Do not output JSON. Just conclude the call when you have gathered all necessary information.
"""

print("Creating Aethex Voice Agent...")
agent_resp = requests.post(f"{BASE_URL}/agents", headers=headers, json={
    "name": "Omnatal AI Assistant",
    "system_prompt": SYSTEM_PROMPT,
    "first_message": "Hi, this is your Omnatal check-in. How are you feeling today?",
    "voice_id": voice_id,
    "language": "english",
    "recording_enabled": True,
    "transcription_enabled": True
})

agent_resp.raise_for_status()
agent = agent_resp.json()

print("=" * 40)
print("SUCCESS!")
print(f"Agent ID: {agent['id']}")
print("=" * 40)
print("Please add this Agent ID to your backend app/config.py or .env as AETHEX_AGENT_ID")
