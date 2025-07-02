'use client';

import 'leaflet/dist/leaflet.css';
import 'leaflet-geosearch/dist/geosearch.css';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import type { LatLng, Icon as LeafletIcon, Map as LeafletMap } from 'leaflet';
import L from 'leaflet';
import { useState, useEffect, useCallback } from 'react';
import { GeoSearchControl, OpenStreetMapProvider } from 'leaflet-geosearch';
import type { SearchResult } from 'leaflet-geosearch/dist/providers/provider';

import { Button } from './ui/button';
import { MapPin } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const markerIcon: LeafletIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});


interface DropOffMapPickerProps {
  onLocationSelect: (location: { lat: number; lng: number, name: string }) => void;
}

const SearchControl = ({ onSelect }: { onSelect: (result: SearchResult) => void }) => {
  const map = useMap();

  useEffect(() => {
    const provider = new OpenStreetMapProvider();

    const searchControl = new (GeoSearchControl as any)({
      provider: provider,
      style: 'bar',
      showMarker: true,
      showPopup: false,
      autoClose: true,
      retainZoomLevel: false,
      animateZoom: true,
      keepResult: true,
      searchLabel: 'Search for an address...',
    });

    map.addControl(searchControl);
    
    const onResult = (e: any) => onSelect(e.location);
    map.on('geosearch/showlocation', onResult);
    
    return () => {
        // HACK: There's a bug in leaflet-geosearch that doesn't clean up the control properly.
        // This is a workaround to manually remove the DOM element.
        const controlElement = document.querySelector('.leaflet-control-geosearch');
        if (controlElement && controlElement.parentNode) {
            controlElement.parentNode.removeChild(controlElement);
        }
        map.off('geosearch/showlocation', onResult);
    };
  }, [map, onSelect]);

  return null;
};

const DropOffMapPicker = ({ onLocationSelect }: DropOffMapPickerProps) => {
  const [map, setMap] = useState<LeafletMap | null>(null);
  const [position, setPosition] = useState<LatLng | null>(null);
  const [positionName, setPositionName] = useState<string>('Selected Location');
  const { toast } = useToast();

  useEffect(() => {
    // Try to get user's current location on load
    if (map) {
      map.locate();
    }
  }, [map]);

  const LocationMarker = () => {
    useMapEvents({
      click(e) {
        setPosition(e.latlng);
        setPositionName(`Location at ${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)}`);
        map?.flyTo(e.latlng);
      },
      locationfound(e) {
        setPosition(e.latlng);
        setPositionName('Your Current Location');
        map?.flyTo(e.latlng, 15);
        toast({ title: "Location Found", description: "Map centered on your location." });
      },
      locationerror() {
        toast({
          title: "Location Error",
          description: "Could not get your location. Please enable permissions.",
          variant: "destructive"
        });
      }
    });

    return position === null ? null : <Marker position={position} icon={markerIcon}></Marker>;
  }

  const handleConfirmLocation = () => {
    if (position) {
      onLocationSelect({ lat: position.lat, lng: position.lng, name: positionName });
    } else {
        toast({
            title: "No Location Selected",
            description: "Please search for or click on the map to select a location first.",
            variant: "destructive"
        })
    }
  };

  return (
    <div className="flex flex-col h-full">
        <MapContainer
            center={[40.7128, -74.0060]}
            zoom={11}
            scrollWheelZoom={true}
            style={{ height: '100%', width: '100%', zIndex: 0 }}
            className="flex-grow"
            whenCreated={setMap}
        >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <LocationMarker />
            <SearchControl onSelect={(result) => {
                const latlng = L.latLng(result.y, result.x);
                setPosition(latlng);
                setPositionName(result.label);
                map?.flyTo(latlng, 16);
            }} />
        </MapContainer>
        <div className="flex justify-between items-center p-4 bg-background border-t">
            <p className="text-sm text-muted-foreground truncate flex-1 pr-4">
                {position ? `Pinned: ${positionName}` : 'Search for a destination or tap the map.'}
            </p>
            <Button onClick={handleConfirmLocation} disabled={!position} type="button" className="bg-green-600 hover:bg-green-700">
                <MapPin className="mr-2 h-4 w-4" /> Confirm Location
            </Button>
        </div>
    </div>
  );
};

export default DropOffMapPicker;
