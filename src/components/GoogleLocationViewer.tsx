'use client';

import { GoogleMap, Marker } from '@react-google-maps/api';
import { Loader2 } from 'lucide-react';
import { useGoogleMapsApi } from '@/context/GoogleMapsApiContext';

const containerStyle = {
  width: '100%',
  height: '400px',
};

interface GoogleLocationViewerProps {
  lat: number;
  lng: number;
}

const GoogleLocationViewer = ({ lat, lng }: GoogleLocationViewerProps) => {
  const { isLoaded, loadError } = useGoogleMapsApi();

  const center = { lat, lng };

  if (loadError) return <div>Error loading maps.</div>;
  if (!isLoaded) return <div className="h-[400px] w-full flex items-center justify-center bg-muted rounded-md"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  
  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={center}
      zoom={15}
      options={{
        disableDefaultUI: true,
        zoomControl: true,
      }}
    >
      <Marker position={center} />
    </GoogleMap>
  );
};

export default GoogleLocationViewer;
