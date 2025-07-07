
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useMemo, useRef } from 'react';
import { getDistance } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

export type Currency = 
  | 'ZAR' | 'USD' | 'EUR' | 'GBP' // International
  | 'DZD' | 'AOA' | 'XOF' | 'BWP' | 'BIF' | 'CVE' | 'XAF' | 'KMF' | 'CDF' 
  | 'DJF' | 'EGP' | 'ERN' | 'SZL' | 'ETB' | 'GMD' | 'GHS' | 'GNF' | 'KES' 
  | 'LSL' | 'LRD' | 'LYD' | 'MGA' | 'MWK' | 'MRU' | 'MUR' | 'MAD' | 'MZN' 
  | 'NAD' | 'NGN' | 'RWF' | 'STN' | 'SCR' | 'SLL' | 'SOS' | 'SSP' | 'SDG' 
  | 'TZS' | 'TND' | 'UGX' | 'ZMW' | 'ZWL';

export type Theme = 'light' | 'dark';

interface ReminderDestination {
  lat: number;
  lng: number;
  name: string;
}

interface SettingsContextType {
  currency: Currency;
  currencySymbol: string;
  setCurrency: (currency: Currency) => void;
  getCurrencySymbol: (currencyCode?: Currency) => string;
  theme: Theme;
  toggleTheme: () => void;
  // Reminder props
  reminderDestination: ReminderDestination | null;
  setReminderDestination: (destination: ReminderDestination | null) => void;
  reminderDistance: number | null;
  isAlerting: boolean;
  setIsAlerting: (isAlerting: boolean) => void;
  hasLocationPermission: boolean | null;
}

const currencySymbols: { [key in Currency]: string } = {
  // International
  USD: '$',
  EUR: '€',
  GBP: '£',
  // African
  ZAR: 'R',
  DZD: 'د.ج',
  AOA: 'Kz',
  BWP: 'P',
  BIF: 'FBu',
  CVE: 'Esc',
  KMF: 'CF',
  CDF: 'FC',
  DJF: 'Fdj',
  EGP: 'E£',
  ERN: 'Nfk',
  SZL: 'E',
  ETB: 'Br',
  GMD: 'D',
  GHS: '₵',
  GNF: 'FG',
  KES: 'KSh',
  LSL: 'L',
  LRD: '$',
  LYD: 'ل.د',
  MGA: 'Ar',
  MWK: 'MK',
  MRU: 'UM',
  MUR: '₨',
  MAD: 'د.م.',
  MZN: 'MT',
  NAD: '$',
  NGN: '₦',
  RWF: 'R₣',
  STN: 'Db',
  SCR: '₨',
  SLL: 'Le',
  SOS: 'S',
  SSP: '£',
  SDG: 'ج.س.',
  TZS: 'TSh',
  TND: 'د.ت',
  UGX: 'USh',
  ZMW: 'ZK',
  ZWL: '$',
  XAF: 'FCFA',
  XOF: 'CFA',
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const ALERT_DISTANCE_METERS = 400;

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const [currency, setCurrencyState] = useState<Currency>('ZAR');
  const [theme, setThemeState] = useState<Theme>('dark');
  const [isInitialized, setIsInitialized] = useState(false);

  // Reminder state
  const [reminderDestination, setReminderDestinationState] = useState<ReminderDestination | null>(null);
  const [reminderDistance, setReminderDistance] = useState<number | null>(null);
  const [isAlerting, setIsAlerting] = useState(false);
  const [hasLocationPermission, setHasLocationPermission] = useState<boolean | null>(null);
  const positionWatcher = useRef<number | null>(null);
  const { toast } = useToast();

  const stopWatching = useCallback(() => {
    if (positionWatcher.current !== null) {
      navigator.geolocation.clearWatch(positionWatcher.current);
      positionWatcher.current = null;
    }
  }, []);

  useEffect(() => {
    if (!reminderDestination) {
      stopWatching();
      setReminderDistance(null);
      return;
    }

    positionWatcher.current = navigator.geolocation.watchPosition(
      (pos) => {
        if (hasLocationPermission !== true) setHasLocationPermission(true);
        const newPosition = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const dist = getDistance(newPosition.lat, newPosition.lng, reminderDestination.lat, reminderDestination.lng);
        setReminderDistance(dist);
        
        if (dist <= ALERT_DISTANCE_METERS && !isAlerting) {
            setIsAlerting(true);

            // Fire a system notification if permission has been granted.
            // This is designed to work even if the app is minimized.
            if ('Notification' in window && Notification.permission === 'granted') {
                // The `vibrate` and `requireInteraction` properties are key
                // for making this feel like an alarm in the background.
                // Looping audio is not reliably supported by browsers for notifications.
                new Notification("Approaching Drop-Off!", {
                    body: `You're almost at ${reminderDestination.name}.`,
                    icon: '/assets/logo.png',
                    // A more insistent vibration pattern
                    vibrate: [400, 200, 400, 200, 400],
                    // Makes the notification sticky until the user interacts with it.
                    requireInteraction: true,
                    // Give the notification a tag so it can be managed if needed,
                    // and prevents multiple notifications from stacking up.
                    tag: 'dropoff-alert',
                });
            }
        }
      },
      (error) => {
        console.error("Geolocation Error:", error);
        if (hasLocationPermission !== false) setHasLocationPermission(false);
        setReminderDestinationState(null); // Cancel reminder on error
        toast({
            variant: 'destructive',
            title: 'Location Tracking Error',
            description: 'Could not track your location. Reminder cancelled.'
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    return () => stopWatching();
  }, [reminderDestination, stopWatching, toast, hasLocationPermission, isAlerting]);

  const setReminderDestination = (destination: ReminderDestination | null) => {
    // When destination is cleared, also reset alerting state
    if (destination === null) {
      setIsAlerting(false);
    }
    setReminderDestinationState(destination);
  };

  useEffect(() => {
    try {
      const storedCurrency = localStorage.getItem('taxi_wav_currency') as Currency | null;
      if (storedCurrency && Object.keys(currencySymbols).includes(storedCurrency)) {
        setCurrencyState(storedCurrency);
      }
      const storedTheme = localStorage.getItem('taxi_wav_theme') as Theme | null;
      if (storedTheme) {
        setThemeState(storedTheme);
      } else {
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            setThemeState('dark');
        } else {
            setThemeState('light');
        }
      }
    } catch (error) {
      console.warn("Could not read settings from localStorage", error);
    }
    setIsInitialized(true);
  }, []);
  
  useEffect(() => {
    if(isInitialized) {
        const root = window.document.documentElement;
        root.classList.remove('light', 'dark');
        root.classList.add(theme);
        try {
            localStorage.setItem('taxi_wav_theme', theme);
        } catch (error) {
            console.warn("Could not save theme to localStorage", error);
        }
    }
  }, [theme, isInitialized]);
  
  const currencySymbol = useMemo(() => currencySymbols[currency] || 'R', [currency]);

  const setCurrency = useCallback((newCurrency: Currency) => {
    try {
      if (Object.keys(currencySymbols).includes(newCurrency)) {
        setCurrencyState(newCurrency);
        localStorage.setItem('taxi_wav_currency', newCurrency);
      }
    } catch (error) {
       console.warn("Could not save currency to localStorage", error);
    }
  }, []);

  const getCurrencySymbol = useCallback((currencyCodeToGet?: Currency): string => {
      const code = currencyCodeToGet || currency;
      return currencySymbols[code] || 'R';
  }, [currency]);
  
  const toggleTheme = useCallback(() => {
    setThemeState((prevTheme) => (prevTheme === 'light' ? 'dark' : 'light'));
  }, []);
  
  const value = useMemo(() => ({ 
    currency, 
    currencySymbol, 
    setCurrency, 
    getCurrencySymbol, 
    theme, 
    toggleTheme,
    reminderDestination,
    setReminderDestination,
    reminderDistance,
    isAlerting,
    setIsAlerting,
    hasLocationPermission,
  }), [
    currency, currencySymbol, setCurrency, getCurrencySymbol, theme, toggleTheme,
    reminderDestination, reminderDistance, isAlerting, hasLocationPermission
  ]);

  return (
    <SettingsContext.Provider value={value}>
      {isInitialized ? children : <div className="min-h-screen bg-gray-900" />}
    </SettingsContext.Provider>
  );
};

export const useSettings = (): SettingsContextType => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};
