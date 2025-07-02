'use client';

import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';
import { useState, useCallback } from 'react';
import { Button } from './ui/button';
import { MapPin, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const containerStyle = {
  width: '100%',
  height: '100%',
};

const defaultCenter = {
  lat: -25.747868, // Pretoria, a more relevant default for ZAR
  lng: 28.229271,
};

interface GoogleMapPickerProps {
  onLocationSelect: (location: { lat: number; lng: number }) => void;
}

const GoogleMapPicker = ({ onLocationSelect }: GoogleMapPickerProps) => {
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script-picker',
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
  });
  const { toast } = useToast();

  const [marker, setMarker] = useState<google.maps.LatLngLiteral | null>(null);

  const onMapClick = useCallback((e: google.maps.MapMouseEvent) => {
    if (e.latLng) {
      setMarker({
        lat: e.latLng.lat(),
        lng: e.latLng.lng(),
      });
    }
  }, []);

  const handleConfirmLocation = () => {
    if (marker) {
      onLocationSelect(marker);
    } else {
      toast({
        title: "No Location Selected",
        description: "Please click on the map to select a location first.",
        variant: "destructive"
      });
    }
  };

  if (loadError) return <div>Error loading maps.</div>;
  if (!isLoaded) return <div className="h-full w-full flex items-center justify-center bg-muted rounded-md"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  if (!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) return <div className="h-full w-full flex items-center justify-center bg-muted rounded-md text-destructive-foreground p-4 text-center">Google Maps API Key is missing. Please add it to your environment variables to use this feature.</div>

  return (
    <div className="flex flex-col h-full">
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={defaultCenter}
        zoom={8}
        onClick={onMapClick}
        options={{
          streetViewControl: false,
          mapTypeControl: false,
        }}
      >
        {marker && <Marker position={marker} />}
      </GoogleMap>
      <div className="flex justify-between items-center p-4 bg-background border-t">
        <p className="text-sm text-muted-foreground truncate flex-1 pr-4">
          {marker ? `Pinned: ${marker.lat.toFixed(4)}, ${marker.lng.toFixed(4)}` : 'Tap the map to pin a location.'}
        </p>
        <Button onClick={handleConfirmLocation} disabled={!marker} type="button">
          <MapPin className="mr-2 h-4 w-4" /> Confirm Location
        </Button>
      </div>
    </div>
  );
};

export default GoogleMapPicker;
