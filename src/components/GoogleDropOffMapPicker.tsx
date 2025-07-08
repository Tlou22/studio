
'use client';

import { GoogleMap, Marker, Autocomplete, TrafficLayer } from '@react-google-maps/api';
import { useState, useCallback, useRef } from 'react';
import { Button } from './ui/button';
import { MapPin, Loader2, Satellite, TrafficCone, Map as MapIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Input } from './ui/input';
import { useGoogleMapsApi } from '@/context/GoogleMapsApiContext';

const containerStyle = {
  width: '100%',
  height: '100%',
};

const defaultCenter = {
  lat: -25.747868,
  lng: 28.229271,
};

interface GoogleDropOffMapPickerProps {
  onLocationSelect: (location: { lat: number; lng: number, name: string }) => void;
}

const GoogleDropOffMapPicker = ({ onLocationSelect }: GoogleDropOffMapPickerProps) => {
  const { isLoaded, loadError } = useGoogleMapsApi();
  const { toast } = useToast();

  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [marker, setMarker] = useState<google.maps.LatLngLiteral | null>(null);
  const [markerName, setMarkerName] = useState('Selected Location');
  const [center, setCenter] = useState(defaultCenter);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const [mapTypeId, setMapTypeId] = useState<google.maps.MapTypeId>(google.maps.MapTypeId.ROADMAP);
  const [showTraffic, setShowTraffic] = useState(false);

  const onLoad = useCallback((mapInstance: google.maps.Map) => {
    setMap(mapInstance);

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setCenter(userLocation);
          setMarker(userLocation);
          setMarkerName("Your Current Location");
          mapInstance.panTo(userLocation);
          mapInstance.setZoom(15);
          toast({
              variant: "success",
              title: "Location Found",
              description: "Map centered on your current location."
          })
        },
        () => {
          toast({ title: "Could not get current location.", description: "Please enable location services or use the search bar.", variant: "destructive" });
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    }
  }, [toast]);

  const onUnmount = useCallback(() => {
    setMap(null);
  }, []);
  
  const onAutocompleteLoad = (autocompleteInstance: google.maps.places.Autocomplete) => {
    autocompleteRef.current = autocompleteInstance;
  };

  const onPlaceChanged = () => {
    if (autocompleteRef.current) {
      const place = autocompleteRef.current.getPlace();
      if (place.geometry?.location) {
        const location = {
          lat: place.geometry.location.lat(),
          lng: place.geometry.location.lng(),
        };
        setMarker(location);
        const name = place.name || `Location at ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`;
        setMarkerName(name);
        toast({ variant: "success", title: "Location Pinned!", description: name });
        map?.panTo(location);
        map?.setZoom(15);
      }
    }
  };

  const onMapClick = useCallback((e: google.maps.MapMouseEvent) => {
    if (e.latLng && window.google) {
      const location = {
        lat: e.latLng.lat(),
        lng: e.latLng.lng(),
      };
      setMarker(location);

      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode({ location }, (results, status) => {
        if (status === 'OK') {
          if (results && results[0]) {
            setMarkerName(results[0].formatted_address);
            toast({ variant: "success", title: "Location Pinned!", description: results[0].formatted_address });
          } else {
            setMarkerName(`Location at ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`);
          }
        } else {
          console.error('Geocoder failed due to: ' + status);
          toast({ title: "Address not found", description: "Could not find an address for the selected location.", variant: "destructive"});
          setMarkerName(`Location at ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`);
        }
      });
    }
  }, [toast]);

  const handleConfirmLocation = () => {
    if (marker) {
      onLocationSelect({ ...marker, name: markerName });
    } else {
        toast({
            title: "No Location Selected",
            description: "Please search for or click on the map to select a location first.",
            variant: "destructive"
        })
    }
  };

  if (loadError) return <div>Error loading maps. Please check your API key and internet connection.</div>;
  if (!isLoaded) return <div className="h-full w-full flex items-center justify-center bg-muted rounded-md"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  
  return (
    <div className="flex flex-col h-full relative">
      <div className="absolute top-3 left-1/2 -translate-x-1/2 w-full max-w-sm z-10 px-4">
        <Autocomplete
            onLoad={onAutocompleteLoad}
            onPlaceChanged={onPlaceChanged}
        >
            <Input type="text" placeholder="Search for an address..." className="w-full shadow-md"/>
        </Autocomplete>
      </div>
      <div className="absolute top-3 right-3 z-10 flex flex-col gap-2">
        <Button
            variant="secondary"
            size="icon"
            onClick={() => setMapTypeId(prev => prev === google.maps.MapTypeId.ROADMAP ? google.maps.MapTypeId.HYBRID : google.maps.MapTypeId.ROADMAP)}
            title={mapTypeId === google.maps.MapTypeId.ROADMAP ? 'Show Satellite View' : 'Show Map View'}
        >
            {mapTypeId === google.maps.MapTypeId.ROADMAP ? <Satellite /> : <MapIcon />}
        </Button>
        <Button
            variant={showTraffic ? "default" : "secondary"}
            size="icon"
            onClick={() => setShowTraffic(prev => !prev)}
            title={showTraffic ? 'Hide Traffic' : 'Show Traffic'}
        >
            <TrafficCone />
        </Button>
      </div>

      <GoogleMap
        mapContainerStyle={containerStyle}
        center={center}
        zoom={8}
        onClick={onMapClick}
        onLoad={onLoad}
        onUnmount={onUnmount}
        options={{
            streetViewControl: false,
            mapTypeControl: false,
        }}
        mapTypeId={mapTypeId}
      >
        {marker && <Marker position={marker} />}
        {showTraffic && <TrafficLayer />}
      </GoogleMap>
      <div className="flex justify-between items-center p-4 bg-background border-t">
        <p className="text-sm text-muted-foreground truncate flex-1 pr-4">
            {marker ? `Pinned: ${markerName}` : 'Search for a destination or tap the map.'}
        </p>
        <Button onClick={handleConfirmLocation} disabled={!marker} type="button" className="bg-green-600 hover:bg-green-700">
            <MapPin className="mr-2 h-4 w-4" /> Confirm Location
        </Button>
      </div>
    </div>
  );
};

export default GoogleDropOffMapPicker;
