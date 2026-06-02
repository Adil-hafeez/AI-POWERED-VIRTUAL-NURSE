"use client";

import { useState, useEffect, useCallback } from "react";
import {
  GoogleMap,
  useJsApiLoader,
  Marker,
  InfoWindow,
} from "@react-google-maps/api";
import { LoadingSpinner } from "./ui/loading-spinner";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { AlertTriangle } from "lucide-react";
import { Button } from "./ui/button";

const containerStyle = {
  width: "100%",
  height: "400px",
  borderRadius: "0.5rem",
};

interface Hospital {
  place_id: string;
  name: string;
  vicinity: string;
  geometry: {
    location: google.maps.LatLngLiteral;
  };
}

export default function Map() {
  const { isLoaded, loadError } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!,
    libraries: ["places"],
  });

  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [center, setCenter] = useState<google.maps.LatLngLiteral | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [selectedHospital, setSelectedHospital] = useState<Hospital | null>(null);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setCenter({ lat: latitude, lng: longitude });
        },
        () => {
          setLocationError(
            "Location access denied. Please enable it in your browser settings to see nearby hospitals."
          );
        }
      );
    } else {
      setLocationError("Geolocation is not supported by your browser.");
    }
  }, []);

  const searchNearbyHospitals = useCallback(() => {
      if (!map || !center) return;

      const placesService = new google.maps.places.PlacesService(map);
      placesService.nearbySearch(
        {
          location: center,
          radius: 5000, // 5km radius
          type: "hospital",
        },
        (results, status) => {
          if (status === google.maps.places.PlacesServiceStatus.OK && results) {
            setHospitals(results as Hospital[]);
          }
        }
      );
  }, [map, center]);


  useEffect(() => {
    if (map && center) {
        searchNearbyHospitals();
    }
  }, [map, center, searchNearbyHospitals]);


  const onUnmount = useCallback(function callback(map: any) {
    setMap(null);
  }, []);

  if (loadError) {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Map Error</AlertTitle>
        <AlertDescription>
          Could not load the map. Please check your API key and network connection.
        </AlertDescription>
      </Alert>
    );
  }

  if (!isLoaded) {
    return (
      <div className="flex h-[400px] w-full items-center justify-center rounded-lg border bg-muted">
        <LoadingSpinner className="h-8 w-8" />
      </div>
    );
  }

  if (locationError) {
      return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Location Error</AlertTitle>
        <AlertDescription>
          {locationError}
        </AlertDescription>
      </Alert>
      );
  }

  return center ? (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={center}
      zoom={14}
      onLoad={setMap}
      onUnmount={onUnmount}
      options={{
        streetViewControl: false,
        mapTypeControl: false,
        fullscreenControl: false,
      }}
    >
      {/* User's location marker */}
      <Marker position={center} title="Your Location" />
      
      {/* Hospital markers */}
      {hospitals.map((hospital) => (
        <Marker
          key={hospital.place_id}
          position={hospital.geometry.location}
          title={hospital.name}
          onClick={() => setSelectedHospital(hospital)}
          icon={{
              url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#d94f4f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s-8-4.5-8-11.5A8 8 0 0 1 12 2a8 8 0 0 1 8 9.5c0 7-8 11.5-8 11.5z"/><path d="M12 10h-2v4h4v-2a2 2 0 0 0-2-2z"/></svg>'),
              scaledSize: new google.maps.Size(30, 30)
          }}
        />
      ))}
      
       {selectedHospital && (
        <InfoWindow
          position={selectedHospital.geometry.location}
          onCloseClick={() => setSelectedHospital(null)}
        >
          <div className="p-1 space-y-1">
            <h3 className="font-bold text-base">{selectedHospital.name}</h3>
            <p className="text-sm text-muted-foreground">{selectedHospital.vicinity}</p>
            <Button 
                variant="link" 
                className="p-0 h-auto"
                onClick={() => {
                    const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(selectedHospital.name)}&destination_place_id=${selectedHospital.place_id}`;
                    window.open(url, '_blank');
                }}
            >
                Get Directions
            </Button>
          </div>
        </InfoWindow>
      )}

    </GoogleMap>
  ) : (
    <div className="flex h-[400px] w-full items-center justify-center rounded-lg border bg-muted">
       <LoadingSpinner className="h-8 w-8" />
       <p className="ml-2">Getting your location...</p>
    </div>
  );
}
