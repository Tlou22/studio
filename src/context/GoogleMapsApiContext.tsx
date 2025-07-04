"use client";

import React, { createContext, useContext, ReactNode } from 'react';
import { useJsApiLoader } from '@react-google-maps/api';

const libraries: "places"[] = ["places"];

interface GoogleMapsApiContextType {
  isLoaded: boolean;
  loadError: Error | undefined;
}

const GoogleMapsApiContext = createContext<GoogleMapsApiContextType | undefined>(undefined);

export const GoogleMapsApiProvider = ({ children }: { children: ReactNode }) => {
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script-main', // Use a single, unique ID for the whole app
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
    libraries,
  });

  const value = { isLoaded, loadError };

  return (
    <GoogleMapsApiContext.Provider value={value}>
      {children}
    </GoogleMapsApiContext.Provider>
  );
};

export const useGoogleMapsApi = (): GoogleMapsApiContextType => {
  const context = useContext(GoogleMapsApiContext);
  if (context === undefined) {
    throw new Error('useGoogleMapsApi must be used within a GoogleMapsApiProvider');
  }
  return context;
};
