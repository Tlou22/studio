"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useMemo } from 'react';

export type Currency = 
  | 'ZAR' | 'USD' | 'EUR' | 'GBP' // International
  | 'DZD' | 'AOA' | 'XOF' | 'BWP' | 'BIF' | 'CVE' | 'XAF' | 'KMF' | 'CDF' 
  | 'DJF' | 'EGP' | 'ERN' | 'SZL' | 'ETB' | 'GMD' | 'GHS' | 'GNF' | 'KES' 
  | 'LSL' | 'LRD' | 'LYD' | 'MGA' | 'MWK' | 'MRU' | 'MUR' | 'MAD' | 'MZN' 
  | 'NAD' | 'NGN' | 'RWF' | 'STN' | 'SCR' | 'SLL' | 'SOS' | 'SSP' | 'SDG' 
  | 'TZS' | 'TND' | 'UGX' | 'ZMW' | 'ZWL';


interface SettingsContextType {
  currency: Currency;
  currencySymbol: string;
  setCurrency: (currency: Currency) => void;
  getCurrencySymbol: (currencyCode?: Currency) => string;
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
  
  const value = useMemo(() => ({ currency, currencySymbol, setCurrency, getCurrencySymbol }), [currency, currencySymbol, setCurrency, getCurrencySymbol]);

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
