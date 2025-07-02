
'use client';

import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import type { LatLngExpression, Icon as LeafletIcon, Map as LeafletMap } from 'leaflet';
import L from 'leaflet';
import React, { useEffect, useState } from 'react';

const markerIcon: LeafletIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41]
});

interface LocationViewerProps {
  lat: number;
  lng: number;
}

const LocationViewer = ({ lat, lng }: LocationViewerProps) => {
  const [map, setMap] = useState<LeafletMap | null>(null);
  const position: LatLngExpression = [lat, lng];
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Cleanup map instance on component unmount
  useEffect(() => {
    return () => {
      map?.remove();
    };
  }, [map]);

  if (!isClient) {
    return (
      <div style={{ height: '400px', width: '100%' }} className="flex items-center justify-center bg-muted rounded-md" />
    );
  }

  return (
    <MapContainer
      center={position}
      zoom={15}
      scrollWheelZoom={false}
      style={{ height: '400px', width: '100%', zIndex: 0 }}
      className="rounded-md"
      ref={setMap}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker position={position} icon={markerIcon}></Marker>
    </MapContainer>
  );
};

export default LocationViewer;
