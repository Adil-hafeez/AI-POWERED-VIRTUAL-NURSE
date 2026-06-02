import axios from "axios";
import {
  AccessibilitySearchRequest,
  AccessibilitySearchResponse,
  AccessiblePlace,
  AccessibilityFeatureFlag,
} from "./types";

const GEO_API_BASE = "https://maps.googleapis.com/maps/api/geocode/json";
const PLACES_NEARBY_URL = "https://maps.googleapis.com/maps/api/place/nearbysearch/json";
const PLACE_DETAILS_URL = "https://maps.googleapis.com/maps/api/place/details/json";
const PLACE_PHOTO_URL = "https://maps.googleapis.com/maps/api/place/photo";

const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
const GOOGLE_PLACES_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY || GOOGLE_MAPS_API_KEY;

console.log("Google API Configuration:", {
  mapsApiKey: GOOGLE_MAPS_API_KEY ? `Present (${GOOGLE_MAPS_API_KEY.substring(0, 10)}...)` : "Missing",
  placesApiKey: GOOGLE_PLACES_API_KEY ? `Present (${GOOGLE_PLACES_API_KEY.substring(0, 10)}...)` : "Missing",
  areSameKey: GOOGLE_MAPS_API_KEY === GOOGLE_PLACES_API_KEY
});

if (!GOOGLE_MAPS_API_KEY || !GOOGLE_PLACES_API_KEY) {
  console.warn("Google Maps/Places API keys are missing. Accessibility search will fail.");
}

interface GeocodeResponse {
  results: Array<{
    formatted_address: string;
    geometry: {
      location: {
        lat: number;
        lng: number;
      };
    };
  }>;
  status: string;
}

interface PlacesNearbyResult {
  place_id: string;
  name: string;
  vicinity?: string;
  rating?: number;
  user_ratings_total?: number;
  opening_hours?: { open_now?: boolean };
  geometry: { location: { lat: number; lng: number } };
  photos?: Array<{ photo_reference: string }>;
}

interface PlacesNearbyResponse {
  status: string;
  results: PlacesNearbyResult[];
  error_message?: string;
}

interface PlaceDetailsResponse {
  status: string;
  result?: {
    formatted_address?: string;
    formatted_phone_number?: string;
    website?: string;
    url?: string;
    opening_hours?: { open_now?: boolean };
    wheelchair_accessible_entrance?: boolean;
    photos?: Array<{ photo_reference: string }>;
  };
}

const haversineDistanceKm = (lat1: number, lng1: number, lat2: number, lng2: number) => {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const R = 6371; // Earth radius km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const formatDistance = (km: number) => {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
};

const applyFeatureFlags = (
  flags: AccessibilityFeatureFlag[],
): { summary: string; details: Record<string, boolean> } => {
  const details: Record<string, boolean> = {};
  flags.forEach((flag) => {
    details[flag] = true;
  });

  const friendlyMap: Record<AccessibilityFeatureFlag, string> = {
    wheelchair_ramp: "Wheelchair ramp",
    wide_entrance: "Wide entrance",
    accessible_restroom: "Accessible restroom",
    braille_signage: "Braille signage",
    audio_guidance: "Audio guidance",
    guide_dogs: "Guide dogs allowed",
    hearing_loops: "Hearing loop",
    visual_alerts: "Visual alerts",
    asl_staff: "ASL-trained staff",
    seating_available: "Seating available",
    elevator_access: "Elevator access",
    accessible_parking: "Accessible parking",
  };

  const summary = flags.length
    ? `Accessibility features: ${flags.map((flag) => friendlyMap[flag]).join(", ")}`
    : "Accessibility information not provided";

  return { summary, details };
};

const buildPhotoUrl = (photoRef?: string) => {
  if (!photoRef) return undefined;
  return `${PLACE_PHOTO_URL}?maxwidth=800&photoreference=${photoRef}&key=${GOOGLE_PLACES_API_KEY}`;
};

const mapPlace = (
  place: PlacesNearbyResult,
  details: PlaceDetailsResponse["result"],
  userFlags: AccessibilityFeatureFlag[],
  origin: { lat: number; lng: number },
): AccessiblePlace => {
  const distanceKm = haversineDistanceKm(
    origin.lat,
    origin.lng,
    place.geometry.location.lat,
    place.geometry.location.lng,
  );

  const { summary, details: flagDetails } = applyFeatureFlags(userFlags);

  const accessibility = {
    wheelchairAccessibleEntrance: details?.wheelchair_accessible_entrance ?? false,
    accessibleRestroom: flagDetails.accessible_restroom || false,
    accessibleParking: flagDetails.accessible_parking || false,
    brailleSignage: flagDetails.braille_signage || false,
    hearingLoop: flagDetails.hearing_loops || false,
    aslStaff: flagDetails.asl_staff || false,
    guideDogsAllowed: flagDetails.guide_dogs || false,
    elevatorAccess: flagDetails.elevator_access || false,
    seatingAvailable: flagDetails.seating_available || false,
    visualAlerts: flagDetails.visual_alerts || false,
    audioGuidance: flagDetails.audio_guidance || false,
  };

  return {
    id: place.place_id,
    name: place.name,
    address: details?.formatted_address || place.vicinity || "Address unavailable",
    vicinity: place.vicinity,
    rating: place.rating,
    totalRatings: place.user_ratings_total,
    phone: details?.formatted_phone_number,
    website: details?.website,
    photoUrl: buildPhotoUrl(details?.photos?.[0]?.photo_reference || place.photos?.[0]?.photo_reference),
    mapsUrl: details?.url,
    isOpenNow: place.opening_hours?.open_now ?? details?.opening_hours?.open_now,
    location: place.geometry.location,
    distanceText: formatDistance(distanceKm),
    accessibility,
    summary,
  };
};

export async function searchAccessiblePlaces(
  payload: AccessibilitySearchRequest,
): Promise<AccessibilitySearchResponse> {
  if (!GOOGLE_MAPS_API_KEY || !GOOGLE_PLACES_API_KEY) {
    throw new Error("Google Maps/Places API keys are not configured.");
  }

  console.log("Starting Google Places search:", {
    address: payload.address,
    searchType: payload.searchType,
    impairment: payload.impairment,
    radius: payload.radiusMeters || 5000,
    featureFlags: payload.featureFlags
  });

  try {
    console.log("Step 1: Geocoding address...");
    const geocodeResp = await axios.get<GeocodeResponse>(GEO_API_BASE, {
      params: {
        address: payload.address,
        key: GOOGLE_MAPS_API_KEY,
      },
    });

    console.log("Geocode response:", {
      status: geocodeResp.data.status,
      resultsCount: geocodeResp.data.results.length,
      firstResult: geocodeResp.data.results[0]?.formatted_address
    });

    if (!geocodeResp.data.results.length) {
      throw new Error("Unable to geocode the specified address.");
    }

    const location = geocodeResp.data.results[0];
    const origin = location.geometry.location;

    console.log("Step 2: Searching nearby places...");
    const nearbyResp = await axios.get<PlacesNearbyResponse>(PLACES_NEARBY_URL, {
      params: {
        location: `${origin.lat},${origin.lng}`,
        radius: payload.radiusMeters || 5000,
        type: payload.searchType,
        key: GOOGLE_PLACES_API_KEY,
        keyword: payload.featureFlags.includes("wheelchair_ramp")
          ? "wheelchair accessible"
          : undefined,
      },
    });

    console.log("Nearby places response:", {
      status: nearbyResp.data.status,
      resultsCount: nearbyResp.data.results?.length || 0,
      errorMessage: nearbyResp.data.error_message
    });

    if (!nearbyResp.data.results?.length) {
      console.log("No places found, returning empty result");
      return {
        location: {
          lat: origin.lat,
          lng: origin.lng,
          address: location.formatted_address,
        },
        places: [],
      };
    }

    console.log("Step 3: Getting place details...");
    const enrichedPlaces: AccessiblePlace[] = [];

    for (const place of nearbyResp.data.results.slice(0, 10)) {
      try {
        console.log(`Getting details for place: ${place.name} (${place.place_id})`);
        const detailsResp = await axios.get<PlaceDetailsResponse>(PLACE_DETAILS_URL, {
          params: {
            place_id: place.place_id,
            key: GOOGLE_PLACES_API_KEY,
            fields:
              "name,formatted_address,formatted_phone_number,website,url,opening_hours,wheelchair_accessible_entrance,geometry,photos,rating,user_ratings_total",
          },
        });

        console.log(`Details response for ${place.name}:`, {
          status: detailsResp.data.status,
          hasWheelchairEntrance: detailsResp.data.result?.wheelchair_accessible_entrance,
          hasPhotos: (detailsResp.data.result?.photos?.length || 0) > 0
        });

        enrichedPlaces.push(
          mapPlace(place, detailsResp.data.result, payload.featureFlags, origin),
        );
      } catch (error) {
        console.warn("Failed to fetch details for place", place.place_id, error);
      }
    }

    console.log(`Successfully processed ${enrichedPlaces.length} places`);
    return {
      location: {
        lat: origin.lat,
        lng: origin.lng,
        address: location.formatted_address,
      },
      places: enrichedPlaces,
    };
  } catch (error) {
    console.error("Google Places API failed:", {
      error: error instanceof Error ? error.message : error,
      stack: error instanceof Error ? error.stack : undefined,
      payload: {
        address: payload.address,
        searchType: payload.searchType,
        impairment: payload.impairment
      }
    });
    throw error;
  }
}
