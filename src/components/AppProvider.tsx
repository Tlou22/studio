"use client";

import { SettingsProvider } from '@/context/SettingsContext';
import GlobalReminderAlert from '@/components/GlobalReminderAlert';
import React from 'react';

export function AppProvider({ children }: { children: React.ReactNode }) {
    return (
        <SettingsProvider>
            {children}
            <GlobalReminderAlert />
        </SettingsProvider>
    );
}
