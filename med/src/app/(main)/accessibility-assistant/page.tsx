"use client";

import { useCallback, useMemo, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Accessibility, AlertTriangle, MapPin, Search, Volume2, ExternalLink } from "lucide-react";
import { GoogleMap, useJsApiLoader } from "@react-google-maps/api";
import {
  AccessibilityFeatureFlag,
  AccessibilityNeed,
  AccessiblePlace,
  AccessibilitySearchResponse,
} from "@/lib/accessibility/types";

// Static libraries array to prevent performance warnings
const GOOGLE_MAPS_LIBRARIES = ["places"];

// Type declaration for global window property
declare global {
  interface Window {
    _accessibilityMarkers?: google.maps.Marker[];
  }
}

const SEARCH_TYPES = [
  { display: "Hospitals", braille: "⠓⠕⠎⠏⠊⠞⠁⠇⠎", value: "hospital" },
  { display: "Pharmacies", braille: "⠏⠓⠁⠗⠍⠁⠉⠽", value: "pharmacy" },
  { display: "Shopping", braille: "⠎⠓⠕⠏⠏⠊⠝⠛", value: "shopping_mall" },
  { display: "Restaurants", braille: "⠗⠑⠎⠞⠁⠥⠺⠁⠝⠞⠎", value: "restaurant" },
  { display: "Hotels", braille: "⠓⠕⠞⠑⠇⠎", value: "hotel" },
  { display: "Attractions", braille: "⠁⠞⠞⠗⠁⠉⠞⠊⠕⠝⠎", value: "tourist_attraction" },
];

const impairmentFeatures: Record<AccessibilityNeed, { label: string; flag: AccessibilityFeatureFlag }[]> = {
  wheelchair: [
    { label: "Wheelchair Ramp", flag: "wheelchair_ramp" },
    { label: "Wide Entrance", flag: "wide_entrance" },
    { label: "Accessible Restroom", flag: "accessible_restroom" },
  ],
  visual: [
    { label: "Braille Signage", flag: "braille_signage" },
    { label: "Audio Guidance", flag: "audio_guidance" },
    { label: "Guide Dogs Allowed", flag: "guide_dogs" },
  ],
  hearing: [
    { label: "Hearing Loops", flag: "hearing_loops" },
    { label: "Visual Alerts", flag: "visual_alerts" },
    { label: "ASL Trained Staff", flag: "asl_staff" },
  ],
  mobility: [
    { label: "Seating Available", flag: "seating_available" },
    { label: "Elevator Access", flag: "elevator_access" },
    { label: "Accessible Parking", flag: "accessible_parking" },
  ],
};

const mapContainerStyle = { width: "100%", height: "400px", borderRadius: "0.75rem" };

const AccessibleMap = ({
  origin,
  places,
}: {
  origin?: { lat: number; lng: number };
  places: AccessiblePlace[];
}) => {
  const { isLoaded, loadError } = useJsApiLoader({
    id: "accessibility-map",
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
    libraries: GOOGLE_MAPS_LIBRARIES,
  });

  // Calculate the center point that includes all locations
  const center = useMemo(() => {
    if (origin) return origin;
    if (places.length === 0) return undefined;
    if (places.length === 1) return places[0].location;
    
    // Calculate the average center of all places
    const avgLat = places.reduce((sum, place) => sum + place.location.lat, 0) / places.length;
    const avgLng = places.reduce((sum, place) => sum + place.location.lng, 0) / places.length;
    return { lat: avgLat, lng: avgLng };
  }, [origin, places]);

  // Calculate appropriate zoom level based on the spread of locations
  const zoom = useMemo(() => {
    if (places.length <= 1) return 15;
    if (places.length <= 3) return 13;
    if (places.length <= 6) return 11;
    return 10;
  }, [places.length]);

  if (!places.length || !center) {
    return (
      <div className="flex h-[400px] w-full items-center justify-center rounded-lg border bg-muted">
        <MapPin className="h-8 w-8 text-muted-foreground" />
        <span className="ml-2 text-sm text-muted-foreground">No locations to display</span>
      </div>
    );
  }

  if (loadError) {
    // Enhanced fallback map display when Google Maps fails
    const isApiNotActivated = loadError.message?.includes('ApiNotActivatedMapError') || 
                             loadError.message?.includes('Google Maps JavaScript API error');
    
    return (
      <div className="h-[400px] w-full rounded-lg border bg-muted relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-green-50">
          <div className="absolute top-4 left-4 bg-white rounded-lg shadow-md p-3 z-10">
            <h3 className="font-semibold text-sm">Google Maps API Not Activated</h3>
            <p className="text-xs text-muted-foreground">
              {isApiNotActivated 
                ? "The Google Maps JavaScript API needs to be activated in Google Cloud Console. Using mock data instead."
                : `Map unavailable (${places.length} locations found)`}
            </p>
          </div>
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-w-2xl w-full">
              {places.map((place, index) => (
                <div key={place.id} className="bg-white rounded-lg shadow-md p-3 hover:shadow-lg transition-shadow">
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-3 h-3 rounded-full flex-shrink-0 ${
                      index === 0 ? "bg-blue-500" : "bg-red-500"
                    }`}></div>
                    <span className="text-xs font-medium truncate">{place.name}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-1">{place.distanceText}</p>
                  <div className="flex flex-wrap gap-1">
                    {Object.entries(place.accessibility).slice(0, 2).map(([key, value]) =>
                      value ? (
                        <Badge key={key} variant="secondary" className="text-xs">
                          {key.replace(/([A-Z])/g, " $1").replace(/_/g, " ").trim()}
                        </Badge>
                      ) : null
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="absolute bottom-4 right-4 bg-white rounded-lg shadow-md p-2">
            <p className="text-xs text-muted-foreground">
              {isApiNotActivated 
                ? "To fix: Enable 'Maps JavaScript API' in Google Cloud Console"
                : "Use the list below for detailed information and directions"}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="flex h-[400px] w-full items-center justify-center rounded-lg border bg-muted">
        <LoadingSpinner className="h-8 w-8" />
        <span className="ml-2 text-sm text-muted-foreground">Loading map…</span>
      </div>
    );
  }

  return (
    <GoogleMap
      center={center}
      zoom={zoom}
      mapContainerStyle={mapContainerStyle}
      options={{ 
        streetViewControl: false, 
        mapTypeControl: false, 
        fullscreenControl: false,
        styles: [
          {
            featureType: "poi",
            elementType: "labels",
            stylers: [{ visibility: "off" }],
          },
        ],
      }}
      onLoad={(map) => {
        // Fit map to show all markers
        if (places.length > 1) {
          const bounds = new window.google.maps.LatLngBounds();
          
          // Add origin to bounds if exists
          if (origin) {
            bounds.extend(new window.google.maps.LatLng(origin.lat, origin.lng));
          }
          
          // Add all places to bounds
          places.forEach(place => {
            bounds.extend(new window.google.maps.LatLng(place.location.lat, place.location.lng));
          });
          
          // Fit the map to the bounds with some padding
          map.fitBounds(bounds, { top: 50, right: 50, bottom: 50, left: 50 });
        }
        
        // Add markers after map is loaded
        const infoWindow = new window.google.maps.InfoWindow();
        
        // Clear existing markers
        if (window._accessibilityMarkers) {
          window._accessibilityMarkers.forEach(marker => marker.setMap(null));
        }
        window._accessibilityMarkers = [];
        
        // Add origin marker
        if (origin) {
          const originMarker = new window.google.maps.Marker({
            position: origin,
            map: map,
            title: "Your Search Location",
            icon: {
              url: "https://maps.google.com/mapfiles/ms/icons/blue-dot.png",
              scaledSize: new window.google.maps.Size(32, 32),
            },
            label: {
              text: "You",
              color: "white",
              fontSize: "12px",
              fontWeight: "bold",
            }
          });
          window._accessibilityMarkers.push(originMarker);
        }
        
        // Add place markers
        places.forEach((place, index) => {
          const marker = new window.google.maps.Marker({
            position: place.location,
            map: map,
            title: place.name,
            icon: {
              url: "https://maps.google.com/mapfiles/ms/icons/red-dot.png",
              scaledSize: new window.google.maps.Size(32, 32),
            },
            label: {
              text: `${index + 1}`,
              color: "white",
              fontSize: "12px",
              fontWeight: "bold",
            }
          });
          
          // Add click listener
          marker.addListener("click", () => {
            infoWindow.setContent(`
              <div style="max-width: 200px;">
                <h3 style="margin: 0 0 8px 0; font-size: 14px; font-weight: bold;">${place.name}</h3>
                <p style="margin: 0 0 4px 0; font-size: 12px; color: #666;">${place.address}</p>
                <p style="margin: 0 0 4px 0; font-size: 12px; color: #666;">${place.distanceText}</p>
                ${place.rating ? `<p style="margin: 0; font-size: 12px;">⭐ ${place.rating} (${place.totalRatings || 0} reviews)</p>` : ''}
              </div>
            `);
            infoWindow.open(map, marker);
          });
          
          window._accessibilityMarkers.push(marker);
        });
      }}
      onUnmount={() => {
        // Clean up markers when component unmounts
        if (window._accessibilityMarkers) {
          window._accessibilityMarkers.forEach(marker => marker.setMap(null));
          window._accessibilityMarkers = [];
        }
      }}
    >
      {/* No child markers needed - we're adding them in onLoad */}
    </GoogleMap>
  );
};

export default function AccessibilityAssistantPage() {
  const [address, setAddress] = useState("");
  const [searchType, setSearchType] = useState(SEARCH_TYPES[0].value);
  const [impairment, setImpairment] = useState<AccessibilityNeed>("wheelchair");
  const [featureFlags, setFeatureFlags] = useState<AccessibilityFeatureFlag[]>([
    "wheelchair_ramp",
    "wide_entrance",
    "accessible_restroom",
  ]);
  const [highContrast, setHighContrast] = useState(false);
  const [textToSpeech, setTextToSpeech] = useState(false);
  const [notes, setNotes] = useState("");
  const [results, setResults] = useState<AccessibilitySearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const featureOptions = impairmentFeatures[impairment];

  const handleFeatureToggle = (flag: AccessibilityFeatureFlag) => {
    setFeatureFlags((prev) =>
      prev.includes(flag) ? prev.filter((item) => item !== flag) : [...prev, flag],
    );
  };

  const handleImpairmentChange = (value: AccessibilityNeed) => {
    setImpairment(value);
    setFeatureFlags(impairmentFeatures[value].map((f) => f.flag));
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address.trim()) {
      setError("Please enter an address to search.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/accessibility/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address,
          searchType,
          impairment,
          featureFlags,
        }),
      });

      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.error || "Failed to fetch accessible places.");
      }

      const data = (await response.json()) as AccessibilitySearchResponse;
      setResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleSpeak = useCallback(
    (text: string) => {
      if (!textToSpeech || typeof window === "undefined") return;
      const utterance = new SpeechSynthesisUtterance(text);
      window.speechSynthesis?.cancel();
      window.speechSynthesis?.speak(utterance);
    },
    [textToSpeech],
  );

  const selectedSearchType = useMemo(
    () => SEARCH_TYPES.find((type) => type.value === searchType),
    [searchType],
  );

  return (
    <div className={`flex flex-col gap-6 ${highContrast ? "bg-black text-white" : ""}`}>
      <div className="space-y-1">
        <h1 className="text-3xl font-bold font-headline tracking-tight flex items-center gap-2">
          <Accessibility className="h-6 w-6" /> Accessibility Assistant
        </h1>
        <p className="text-muted-foreground">
          Discover inclusive locations near you with filters tailored to mobility, vision, or hearing needs.
        </p>
      </div>

      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle>Accessibility Preferences</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="space-y-3">
            <Label htmlFor="address">Address</Label>
            <Input
              id="address"
              placeholder="e.g., 123 Main St, City, Country"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              We use Google Maps to locate nearby accessible places.
            </p>
          </div>
          <div className="space-y-3">
            <Label>Looking For</Label>
            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {SEARCH_TYPES.map((type) => (
                <Button
                  key={type.value}
                  variant={type.value === searchType ? "default" : "outline"}
                  className="w-full justify-between"
                  onClick={() => setSearchType(type.value)}
                >
                  <span>
                    <span className="font-mono mr-2">{type.braille}</span>
                    {type.display}
                  </span>
                  {type.value === searchType && <Badge variant="secondary">Selected</Badge>}
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <Label>Accessibility Needs</Label>
            <div className="grid grid-cols-2 gap-2">
              {(["wheelchair", "visual", "hearing", "mobility"] as AccessibilityNeed[]).map((need) => (
                <Button
                  key={need}
                  type="button"
                  variant={impairment === need ? "default" : "outline"}
                  onClick={() => handleImpairmentChange(need)}
                >
                  {need === "wheelchair" && "Wheelchair"}
                  {need === "visual" && "Visual"}
                  {need === "hearing" && "Hearing"}
                  {need === "mobility" && "Mobility"}
                </Button>
              ))}
            </div>
            <div className="rounded-lg border p-3 space-y-2">
              <p className="text-sm font-medium">Required Features</p>
              {featureOptions.map((feature) => (
                <label key={feature.flag} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={featureFlags.includes(feature.flag)}
                    onChange={() => handleFeatureToggle(feature.flag)}
                    className="accent-primary"
                  />
                  {feature.label}
                </label>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Additional Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <Label htmlFor="notes">Specific Needs or Notes</Label>
            <Textarea
              id="notes"
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Mention mobility aids, sensory requirements, or support animals."
            />
          </div>
          <div className="space-y-4 rounded-lg border p-4 bg-muted/40">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">High Contrast Mode</p>
                <p className="text-xs text-muted-foreground">Enhances contrast for improved readability.</p>
              </div>
              <Switch checked={highContrast} onCheckedChange={setHighContrast} />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Text to Speech</p>
                <p className="text-xs text-muted-foreground">Read results aloud for auditory guidance.</p>
              </div>
              <Switch checked={textToSpeech} onCheckedChange={setTextToSpeech} />
            </div>
            <Button onClick={handleSearch} disabled={loading} className="w-full">
              {loading ? <LoadingSpinner className="h-5 w-5" /> : <Search className="h-4 w-4 mr-2" />} Search Accessible Places
            </Button>
            {error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
      </Card>

      {results && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">Results for</p>
              <p className="font-semibold">
                {selectedSearchType?.display} near {results.location?.address || address}
              </p>
            </div>
          </div>

          {results.places.length === 0 ? (
            <Alert>
              <AlertTitle>No locations found</AlertTitle>
              <AlertDescription>
                We couldn't find matching places near this address. Try widening the search radius or adjusting required features.
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <AccessibleMap origin={results.location} places={results.places} />
              <Accordion type="single" collapsible className="space-y-4">
                {results.places.map((place) => (
                  <AccordionItem key={place.id} value={place.id} className="border rounded-lg p-2">
                    <AccordionTrigger className="text-left">
                      <div>
                        <p className="font-semibold">{place.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {place.address} • {place.distanceText}
                        </p>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-3">
                          {place.photoUrl && (
                            <img
                              src={place.photoUrl}
                              alt={`Photo of ${place.name}`}
                              className="h-48 w-full rounded-lg object-cover"
                            />
                          )}
                          <div className="text-sm space-y-2">
                            <p>
                              <strong>Rating:</strong> {place.rating ?? "N/A"} ({place.totalRatings ?? 0} reviews)
                            </p>
                            <p>
                              <strong>Contact:</strong> {place.phone ?? "Unavailable"}
                            </p>
                            <p>
                              <strong>Website:</strong>{" "}
                              {place.website ? (
                                <a href={place.website} className="text-primary underline" target="_blank" rel="noreferrer">
                                  Visit site
                                </a>
                              ) : (
                                "Unavailable"
                              )}
                            </p>
                            <div className="flex gap-2 mt-2">
                              {place.mapsUrl && (
                                <Button asChild variant="outline" size="sm">
                                  <a href={place.mapsUrl} target="_blank" rel="noreferrer">
                                    <ExternalLink className="h-4 w-4 mr-1" />
                                    Google Maps
                                  </a>
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <p className="text-sm text-muted-foreground">Accessibility Summary</p>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleSpeak(`${place.name}. ${place.summary}`)}
                              disabled={!textToSpeech}
                            >
                              <Volume2 className="h-4 w-4" />
                              <span className="sr-only">Read details aloud</span>
                            </Button>
                          </div>
                          <p className="text-sm">{place.summary}</p>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            {Object.entries(place.accessibility).map(([key, value]) =>
                              value ? (
                                <Badge key={key} variant="secondary" className="w-fit">
                                  {key.replace(/([A-Z])/g, " $1").replace(/_/g, " ")}
                                </Badge>
                              ) : null,
                            )}
                          </div>
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </>
          )}
        </div>
      )}
    </div>
  );
}
