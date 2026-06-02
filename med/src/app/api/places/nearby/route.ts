import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { endpoint, place_id, fields, key, ...otherParams } = body;
    
    console.log("Server: Received request", endpoint ? `for ${endpoint}` : "for nearby search");
    
    let GOOGLE_PLACES_API;
    
    if (endpoint === "details") {
      // Places Details API
      GOOGLE_PLACES_API = "https://maps.googleapis.com/maps/api/place/details/json";
      
      const params = new URLSearchParams({
        place_id: place_id,
        fields: fields || "name,formatted_phone_number,formatted_address,rating",
        key: key
      });
      
      console.log("Server: Making API call to Google Places Details");
      const response = await fetch(`${GOOGLE_PLACES_API}?${params}`);
      
      if (!response.ok) {
        console.error("Server: Google Places Details API error:", response.status, response.statusText);
        throw new Error(`Google Places Details API error: ${response.status}`);
      }
      
      const data = await response.json();
      console.log("Server: Google Places Details response status:", data.status);
      
      return NextResponse.json(data.result || {});
      
    } else {
      // Places Nearby Search API
      GOOGLE_PLACES_API = "https://maps.googleapis.com/maps/api/place/nearbysearch/json";
      
      const { location, radius, type, keyword, language, region } = otherParams;
      
      // Build URL with parameters
      const params = new URLSearchParams({
        location: location,
        radius: radius.toString(),
        type: type,
        keyword: keyword,
        language: language,
        region: region,
        key: key
      });
      
      console.log("Server: Making API call to Google Places Nearby");
      
      // Make server-side request to Google Places API
      const response = await fetch(`${GOOGLE_PLACES_API}?${params}`);
      
      if (!response.ok) {
        console.error("Server: Google Places Nearby API error:", response.status, response.statusText);
        throw new Error(`Google Places Nearby API error: ${response.status}`);
      }
      
      const data = await response.json();
      console.log("Server: Google Places Nearby response status:", data.status);
      console.log("Server: Found", data.results?.length || 0, "places");
      
      // Return the Google Places API response
      return NextResponse.json(data);
    }
    
  } catch (error) {
    console.error("Server: Error in places API route:", error);
    return NextResponse.json(
      { error: "Failed to fetch places data", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
