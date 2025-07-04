"use client";

import { SettingsProvider } from '@/context/SettingsContext';
import { GoogleMapsApiProvider } from '@/context/GoogleMapsApiContext';
import GlobalReminderAlert from '@/components/GlobalReminderAlert';
import React from 'react';

export function AppProvider({ children }: { children: React.ReactNode }) {
    return (
        <GoogleMapsApiProvider>
            <SettingsProvider>
                {children}
                <GlobalReminderAlert />
            </SettingsProvider>
        </GoogleMapsApiProvider>
    );
}
