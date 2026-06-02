import os
from dotenv import load_dotenv
import requests

# Load environment variables
load_dotenv()

# Test the API key
api_key = os.getenv('PLACES_API_KEY')
print(f"API Key loaded: {api_key}")

# Test a simple places search
url = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
params = {
    'location': '40.7128,-74.0060',  # New York
    'radius': '5000',
    'type': 'hospital',
    'key': api_key
}

try:
    response = requests.get(url, params=params)
    print(f"Status Code: {response.status_code}")
    print(f"Response: {response.text[:500]}...")
    
    if response.status_code == 200:
        data = response.json()
        if 'results' in data and len(data['results']) > 0:
            print(f"✅ Found {len(data['results'])} places")
        else:
            print("❌ No places found")
    else:
        print(f"❌ API Error: {response.status_code}")
        
except Exception as e:
    print(f"❌ Error: {str(e)}")
