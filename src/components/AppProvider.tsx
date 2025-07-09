"use client";

import { SettingsProvider } from '@/context/SettingsContext';
import { GoogleMapsApiProvider } from '@/context/GoogleMapsApiContext';
import { AuthProvider } from '@/context/AuthContext';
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
