// Test script to verify Google Places API key
const axios = require('axios');

const API_KEY = 'AIzaSyAxB7gp0j9goGxC2KRAjbO-DwG1tXURmmA';

async function testApiKey() {
  console.log('Testing Google Places API key:', API_KEY.substring(0, 10) + '...');
  
  try {
    // Test 1: Geocoding
    console.log('\n=== Test 1: Geocoding ===');
    const geocodeUrl = `https://maps.googleapis.com/maps/api/geocode/json`;
    const geocodeResponse = await axios.get(geocodeUrl, {
      params: {
        address: 'New York, NY',
        key: API_KEY
      }
    });
    
    console.log('Geocode Status:', geocodeResponse.data.status);
    console.log('Results Count:', geocodeResponse.data.results.length);
    console.log('Error Message:', geocodeResponse.data.error_message || 'None');
    
    if (geocodeResponse.data.status === 'REQUEST_DENIED') {
      console.log('\n❌ ISSUE IDENTIFIED:');
      console.log('The Geocoding API is not enabled for this API key.');
      console.log('You need to enable the "Geocoding API" in Google Cloud Console.');
      console.log('Go to: https://console.cloud.google.com/apis/library/geocoding-backend-api');
      return;
    }
    
    if (geocodeResponse.data.results.length > 0) {
      const location = geocodeResponse.data.results[0].geometry.location;
      console.log('Location:', location);
      
      // Test 2: Nearby Places Search
      console.log('\n=== Test 2: Nearby Places Search ===');
      const placesUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json`;
      const placesResponse = await axios.get(placesUrl, {
        params: {
          location: `${location.lat},${location.lng}`,
          radius: 5000,
          type: 'restaurant',
          key: API_KEY
        }
      });
      
      console.log('Places Status:', placesResponse.data.status);
      console.log('Places Count:', placesResponse.data.results?.length || 0);
      console.log('Error Message:', placesResponse.data.error_message || 'None');
      
      if (placesResponse.data.status === 'REQUEST_DENIED') {
        console.log('\n❌ ISSUE IDENTIFIED:');
        console.log('The Places API is not enabled for this API key.');
        console.log('You need to enable the "Places API" in Google Cloud Console.');
        console.log('Go to: https://console.cloud.google.com/apis/library/places-backend');
        return;
      }
      
      if (placesResponse.data.results?.length > 0) {
        console.log('Sample place:', placesResponse.data.results[0].name);
        
        // Test 3: Place Details
        console.log('\n=== Test 3: Place Details ===');
        const placeId = placesResponse.data.results[0].place_id;
        const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json`;
        const detailsResponse = await axios.get(detailsUrl, {
          params: {
            place_id: placeId,
            key: API_KEY,
            fields: 'name,formatted_address,wheelchair_accessible_entrance,rating'
          }
        });
        
        console.log('Details Status:', detailsResponse.data.status);
        console.log('Place Name:', detailsResponse.data.result?.name);
        console.log('Wheelchair Accessible:', detailsResponse.data.result?.wheelchair_accessible_entrance || 'Not specified');
        console.log('Error Message:', detailsResponse.data.error_message || 'None');
        
        if (detailsResponse.data.status === 'REQUEST_DENIED') {
          console.log('\n❌ ISSUE IDENTIFIED:');
          console.log('The Place Details API is not enabled for this API key.');
          console.log('This is usually part of the Places API, but may need additional configuration.');
          return;
        }
      }
    }
    
    console.log('\n✅ All API tests passed! The API key is working correctly.');
    
  } catch (error) {
    console.error('\n❌ API key test failed:', error.message);
    if (error.response) {
      console.error('Response Status:', error.response.status);
      console.error('Response Data:', error.response.data);
    }
  }
}

testApiKey();
