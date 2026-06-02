import {
  AccessibilitySearchRequest,
  AccessibilitySearchResponse,
  AccessiblePlace,
  AccessibilityNeed,
} from "./types";

const mockPlaces: Partial<AccessiblePlace>[] = [
  {
    id: "mock-hospital-1",
    name: "City General Hospital",
    address: "123 Medical Center Dr, Downtown",
    rating: 4.2,
    totalRatings: 1250,
    phone: "(555) 123-4567",
    website: "https://citygeneral.example.com",
    location: { lat: 40.7128, lng: -74.0060 },
    distanceText: "0.8 km",
    summary: "Full-service hospital with wheelchair accessible entrance, accessible restrooms, and elevator access. Braille signage available throughout.",
    accessibility: {
      wheelchairAccessibleEntrance: true,
      accessibleRestroom: true,
      accessibleParking: true,
      brailleSignage: true,
      hearingLoop: true,
      aslStaff: false,
      guideDogsAllowed: true,
      elevatorAccess: true,
      seatingAvailable: true,
      visualAlerts: true,
      audioGuidance: false,
    },
  },
  {
    id: "mock-pharmacy-1",
    name: "MedPlus Pharmacy",
    address: "456 Health St, Medical District",
    rating: 4.5,
    totalRatings: 320,
    phone: "(555) 987-6543",
    website: "https://medplus.example.com",
    location: { lat: 40.7130, lng: -74.0055 },
    distanceText: "1.2 km",
    summary: "Pharmacy with wheelchair accessible entrance and accessible parking. Staff trained to assist customers with mobility needs.",
    accessibility: {
      wheelchairAccessibleEntrance: true,
      accessibleRestroom: false,
      accessibleParking: true,
      brailleSignage: false,
      hearingLoop: false,
      aslStaff: false,
      guideDogsAllowed: true,
      elevatorAccess: false,
      seatingAvailable: true,
      visualAlerts: false,
      audioGuidance: false,
    },
  },
  {
    id: "mock-restaurant-1",
    name: "The Accessible Bistro",
    address: "789 Dining Ave, Restaurant Row",
    rating: 4.7,
    totalRatings: 890,
    phone: "(555) 246-8135",
    website: "https://accessiblebistro.example.com",
    location: { lat: 40.7140, lng: -74.0070 },
    distanceText: "1.5 km",
    summary: "Restaurant with full accessibility features including wheelchair accessible entrance, accessible restrooms, braille menus, and hearing loop system.",
    accessibility: {
      wheelchairAccessibleEntrance: true,
      accessibleRestroom: true,
      accessibleParking: true,
      brailleSignage: true,
      hearingLoop: true,
      aslStaff: true,
      guideDogsAllowed: true,
      elevatorAccess: true,
      seatingAvailable: true,
      visualAlerts: true,
      audioGuidance: true,
    },
  },
  {
    id: "mock-shopping-1",
    name: "Accessible Shopping Mall",
    address: "321 Commerce Blvd, Shopping District",
    rating: 4.0,
    totalRatings: 2100,
    phone: "(555) 369-2580",
    website: "https://accessiblemall.example.com",
    location: { lat: 40.7150, lng: -74.0040 },
    distanceText: "2.1 km",
    summary: "Shopping mall with comprehensive accessibility features including wheelchair access, elevators, accessible restrooms, and assistance services.",
    accessibility: {
      wheelchairAccessibleEntrance: true,
      accessibleRestroom: true,
      accessibleParking: true,
      brailleSignage: true,
      hearingLoop: false,
      aslStaff: false,
      guideDogsAllowed: true,
      elevatorAccess: true,
      seatingAvailable: true,
      visualAlerts: true,
      audioGuidance: false,
    },
  },
  {
    id: "mock-hotel-1",
    name: "InnStay Accessible Hotel",
    address: "567 Hospitality Way, Hotel District",
    rating: 4.3,
    totalRatings: 670,
    phone: "(555) 147-2589",
    website: "https://innstay.example.com",
    location: { lat: 40.7110, lng: -74.0080 },
    distanceText: "2.8 km",
    summary: "Hotel with accessible rooms, wheelchair accessible entrance, pool lift, and staff trained in accessibility assistance.",
    accessibility: {
      wheelchairAccessibleEntrance: true,
      accessibleRestroom: true,
      accessibleParking: true,
      brailleSignage: false,
      hearingLoop: true,
      aslStaff: false,
      guideDogsAllowed: true,
      elevatorAccess: true,
      seatingAvailable: true,
      visualAlerts: false,
      audioGuidance: false,
    },
  },
];

export function getMockData(request: AccessibilitySearchRequest): AccessibilitySearchResponse {
  // Filter mock data based on search type
  let filteredPlaces = mockPlaces.filter(place => {
    switch (request.searchType) {
      case "hospital":
        return place.name?.toLowerCase().includes("hospital") || place.name?.toLowerCase().includes("medical");
      case "pharmacy":
        return place.name?.toLowerCase().includes("pharmacy") || place.name?.toLowerCase().includes("med");
      case "restaurant":
        return place.name?.toLowerCase().includes("restaurant") || place.name?.toLowerCase().includes("bistro");
      case "shopping_mall":
        return place.name?.toLowerCase().includes("shopping") || place.name?.toLowerCase().includes("mall");
      case "hotel":
        return place.name?.toLowerCase().includes("hotel") || place.name?.toLowerCase().includes("inn");
      case "tourist_attraction":
        return true; // Include all for attractions
      default:
        return true;
    }
  });

  // Apply accessibility feature filtering
  if (request.featureFlags.length > 0) {
    filteredPlaces = filteredPlaces.filter(place => {
      return request.featureFlags.every(flag => {
        switch (flag) {
          case "wheelchair_ramp":
            return place.accessibility?.wheelchairAccessibleEntrance;
          case "wide_entrance":
            return place.accessibility?.wheelchairAccessibleEntrance;
          case "accessible_restroom":
            return place.accessibility?.accessibleRestroom;
          case "braille_signage":
            return place.accessibility?.brailleSignage;
          case "audio_guidance":
            return place.accessibility?.audioGuidance;
          case "guide_dogs":
            return place.accessibility?.guideDogsAllowed;
          case "hearing_loops":
            return place.accessibility?.hearingLoop;
          case "visual_alerts":
            return place.accessibility?.visualAlerts;
          case "asl_staff":
            return place.accessibility?.aslStaff;
          case "seating_available":
            return place.accessibility?.seatingAvailable;
          case "elevator_access":
            return place.accessibility?.elevatorAccess;
          case "accessible_parking":
            return place.accessibility?.accessibleParking;
          default:
            return true;
        }
      });
    });
  }

  return {
    location: {
      lat: 40.7128,
      lng: -74.0060,
      address: request.address,
    },
    places: filteredPlaces.slice(0, 8) as AccessiblePlace[],
  };
}
