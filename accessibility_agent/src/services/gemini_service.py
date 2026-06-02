import requests
from utils.config import GEMINI_API_KEY

def query_gemini(prompt):
    url = "https://gemini.googleapis.com/v1/generateText"
    headers = {
        "Authorization": f"Bearer {GEMINI_API_KEY}",
        "Content-Type": "application/json"
    }
    data = {
        "prompt": prompt,
        "maxTokens": 300
    }
    response = requests.post(url, headers=headers, json=data)
    return response.json()
