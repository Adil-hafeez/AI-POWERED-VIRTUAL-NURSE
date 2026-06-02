export type AccessibilityNeed =
  | "wheelchair"
  | "visual"
  | "hearing"
  | "mobility";

export type AccessibilityFeatureFlag =
  | "wheelchair_ramp"
  | "wide_entrance"
  | "accessible_restroom"
  | "braille_signage"
  | "audio_guidance"
  | "guide_dogs"
  | "hearing_loops"
  | "visual_alerts"
  | "asl_staff"
  | "seating_available"
  | "elevator_access"
  | "accessible_parking";

export interface AccessibilitySearchRequest {
  address: string;
  searchType: string;
  impairment: AccessibilityNeed;
  radiusMeters?: number;
  featureFlags: AccessibilityFeatureFlag[];
}

export interface AccessiblePlaceAccessibility {
  wheelchairAccessibleEntrance?: boolean;
  accessibleRestroom?: boolean;
  accessibleParking?: boolean;
  brailleSignage?: boolean;
  hearingLoop?: boolean;
  aslStaff?: boolean;
  guideDogsAllowed?: boolean;
  elevatorAccess?: boolean;
  seatingAvailable?: boolean;
  visualAlerts?: boolean;
  audioGuidance?: boolean;
}

export interface AccessiblePlace {
  id: string;
  name: string;
  address: string;
  vicinity?: string;
  rating?: number;
  totalRatings?: number;
  phone?: string;
  website?: string;
  photoUrl?: string;
  mapsUrl?: string;
  isOpenNow?: boolean;
  location: {
    lat: number;
    lng: number;
  };
  distanceText?: string;
  accessibility: AccessiblePlaceAccessibility;
  summary: string;
}

export interface AccessibilitySearchResponse {
  location?: {
    lat: number;
    lng: number;
    address: string;
  };
  places: AccessiblePlace[];
}
