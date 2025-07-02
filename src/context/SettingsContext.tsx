"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Currency = 'ZAR' | 'USD' | 'EUR' | 'GBP';

interface SettingsContextType {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  getCurrencySymbol: (currencyCode?: Currency) => string;
}

const currencySymbols: { [key in Currency]: string } = {
  ZAR: 'R',
  USD: '$',
  EUR: '€',
  GBP: '£',
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const [currency, setCurrencyState] = useState<Currency>('ZAR');
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    try {
      const storedCurrency = localStorage.getItem('taxi_wav_currency') as Currency | null;
      if (storedCurrency && Object.keys(currencySymbols).includes(storedCurrency)) {
        setCurrencyState(storedCurrency);
      }
    } catch (error) {
      console.warn("Could not read currency from localStorage", error);
    }
    setIsInitialized(true);
  }, []);

  const setCurrency = (newCurrency: Currency) => {
    try {
      if (Object.keys(currencySymbols).includes(newCurrency)) {
        setCurrencyState(newCurrency);
        localStorage.setItem('taxi_wav_currency', newCurrency);
      }
    } catch (error) {
       console.warn("Could not save currency to localStorage", error);
    }
  };

  const getCurrencySymbol = (currencyCode: Currency = currency): string => {
    return currencySymbols[currencyCode] || 'R';
  };

  const value = { currency, setCurrency, getCurrencySymbol };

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
