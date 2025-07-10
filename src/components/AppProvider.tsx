
"use client";

import { SettingsProvider } from '@/context/SettingsContext';
import { AuthProvider } from '@/context/AuthContext';
import { GoogleMapsApiProvider } from '@/context/GoogleMapsApiContext';
import React from 'react';

export function AppProvider({ children }: { children: React.ReactNode }) {
    return (
        <AuthProvider>
            <GoogleMapsApiProvider>
                <SettingsProvider>
                    {children}
                </SettingsProvider>
            </GoogleMapsApiProvider>
        </AuthProvider>
    );
}
