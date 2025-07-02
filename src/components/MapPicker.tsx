'use client';

import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import type { LatLng, Icon, Map as LeafletMap } from 'leaflet';
import L from 'leaflet';
import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { LocateFixed, MapPin } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const markerIcon: Icon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41]
});

interface MapPickerProps {
  onLocationSelect: (location: { lat: number; lng: number }) => void;
}

const MapEvents = ({ setPosition, map }: { setPosition: (pos: LatLng) => void; map: LeafletMap | null }) => {
  const { toast } = useToast();
  useMapEvents({
    click(e) {
      setPosition(e.latlng);
    },
    locationfound(e) {
      setPosition(e.latlng);
      map?.flyTo(e.latlng, 15);
    },
    locationerror(e) {
      toast({
        title: "Location Error",
        description: e.message || "Could not get your location. Please enable location permissions in your browser.",
        variant: "destructive"
      });
    }
  });
  return null;
}

const MapPicker = ({ onLocationSelect }: MapPickerProps) => {
  const [map, setMap] = useState<LeafletMap | null>(null);
  const [position, setPosition] = useState<LatLng | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    // When the component unmounts, clean up the map instance
    return () => {
      map?.remove();
    };
  }, [map]);


  const handleLocateMe = () => {
    map?.locate();
  };

  const handleConfirmLocation = () => {
    if (position) {
      onLocationSelect({ lat: position.lat, lng: position.lng });
    } else {
        toast({
            title: "No Location Selected",
            description: "Please click on the map to select a location first.",
            variant: "destructive"
        })
    }
  };

  return (
    <div className="flex flex-col h-full">
        <MapContainer
            center={[40.7128, -74.0060]} // Default to NYC
            zoom={11}
            scrollWheelZoom={true}
            style={{ height: '100%', width: '100%', zIndex: 0 }}
            ref={setMap}
            className="flex-grow"
        >
            <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapEvents setPosition={setPosition} map={map} />
            {position && <Marker position={position} icon={markerIcon}></Marker>}
        </MapContainer>
        <div className="flex justify-between p-4 bg-background border-t">
            <Button onClick={handleLocateMe} variant="outline" type="button" disabled={!map}>
                <LocateFixed className="mr-2 h-4 w-4" /> Use My Location
            </Button>
            <Button onClick={handleConfirmLocation} disabled={!position} type="button">
                <MapPin className="mr-2 h-4 w-4" /> Confirm Location
            </Button>
        </div>
    </div>
  );
};

export default MapPicker;
