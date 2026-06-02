import { NextResponse } from "next/server";
import { searchAccessiblePlaces } from "@/lib/accessibility/google";
import { getMockData } from "@/lib/accessibility/mock-data";
import { AccessibilitySearchRequest } from "@/lib/accessibility/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<AccessibilitySearchRequest>;

    if (!body.address || !body.searchType || !body.impairment) {
      return NextResponse.json(
        { error: "Missing address, searchType, or impairment" },
        { status: 400 },
      );
    }

    // Check if Google Maps API keys are available
    const googleMapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    const googlePlacesApiKey = process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY || googleMapsApiKey;

    console.log("API Keys check:", {
      googleMapsApiKey: googleMapsApiKey ? "Present" : "Missing",
      googlePlacesApiKey: googlePlacesApiKey ? "Present" : "Missing",
      mapsKeyPrefix: googleMapsApiKey?.substring(0, 10) + "...",
      placesKeyPrefix: googlePlacesApiKey?.substring(0, 10) + "..."
    });

    if (!googleMapsApiKey || !googlePlacesApiKey) {
      console.warn("Google Maps/Places API keys not configured. Using mock data.");
      const mockResponse = getMockData(body as AccessibilitySearchRequest);
      return NextResponse.json(mockResponse);
    }

    console.log("Attempting Google Places API call for:", body.address, body.searchType);
    
    try {
      const response = await searchAccessiblePlaces({
        address: body.address,
        searchType: body.searchType,
        impairment: body.impairment,
        radiusMeters: body.radiusMeters ?? 5000,
        featureFlags: body.featureFlags ?? [],
      });

      console.log("Google API successful, found:", response.places.length, "places");
      return NextResponse.json(response);
    } catch (googleError) {
      console.error("Google Maps API failed with detailed error:", {
        error: googleError instanceof Error ? googleError.message : googleError,
        stack: googleError instanceof Error ? googleError.stack : undefined,
        address: body.address,
        searchType: body.searchType,
        apiKey: googlePlacesApiKey?.substring(0, 10) + "..."
      });
      
      console.warn("Falling back to mock data due to Google API failure");
      const mockResponse = getMockData(body as AccessibilitySearchRequest);
      return NextResponse.json(mockResponse);
    }
  } catch (error) {
    console.error("Accessibility search failed", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    );
  }
}
