import os
import requests
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Get API key from environment
API_KEY = os.getenv('PLACES_API_KEY')

if not API_KEY:
    print("❌ Error: PLACES_API_KEY not found in .env file")
    exit(1)

# Test location (New York City)
test_location = {
    'lat': 40.7128,
    'lng': -74.0060
}

def test_places_api():
    """Test the Google Places API with the current API key."""
    print(f"🔍 Testing Google Places API with key: {API_KEY[:10]}...")
    
    # Test Nearby Search endpoint
    url = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
    params = {
        'location': f"{test_location['lat']},{test_location['lng']}",
        'radius': 5000,  # 5km radius
        'type': 'hospital',
        'key': API_KEY
    }
    
    try:
        print("\n🔍 Making test request to Google Places API...")
        response = requests.get(url, params=params, timeout=10)
        data = response.json()
        
        print(f"\n📡 Response status: {response.status_code}")
        print(f"📝 API status: {data.get('status')}")
        
        if 'error_message' in data:
            print(f"❌ Error: {data['error_message']}")
        
        if data.get('status') == 'OK':
            print(f"✅ Success! Found {len(data.get('results', []))} hospitals")
            print("\n🏥 First result:")
            if data.get('results'):
                first_result = data['results'][0]
                print(f"Name: {first_result.get('name')}")
                print(f"Address: {first_result.get('vicinity')}")
                print(f"Place ID: {first_result.get('place_id')}")
        else:
            print(f"❌ API returned status: {data.get('status')}")
            
    except Exception as e:
        print(f"\n❌ Error making request: {str(e)}")
        if hasattr(e, 'response') and hasattr(e.response, 'text'):
            print(f"Response: {e.response.text}")

if __name__ == "__main__":
    test_places_api()
