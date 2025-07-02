"use client";

import { useState, useMemo } from 'react';
import { useSettings } from '@/context/SettingsContext';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";

const FareCalculator = () => {
  const [farePerPerson, setFarePerPerson] = useState('');
  const [numPeople, setNumPeople] = useState('1');
  const [amountPaid, setAmountPaid] = useState('');

  const { getCurrencySymbol } = useSettings();
  const currencySymbol = getCurrencySymbol();
  
  const totalFare = useMemo(() => {
    const fare = parseFloat(farePerPerson);
    const people = parseInt(numPeople, 10);
    if (!isNaN(fare) && !isNaN(people) && people > 0) {
      return fare * people;
    }
    return 0;
  }, [farePerPerson, numPeople]);
  
  const change = useMemo(() => {
    const paid = parseFloat(amountPaid);
    if (!isNaN(paid) && totalFare > 0 && paid >= totalFare) {
      return paid - totalFare;
    }
    return null;
  }, [amountPaid, totalFare]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <label htmlFor="farePerPerson" className="text-sm font-medium">Fare per Person ({currencySymbol})</label>
          <Input 
            id="farePerPerson" 
            type="number" 
            placeholder="e.g., 15.50"
            value={farePerPerson}
            onChange={(e) => setFarePerPerson(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="numPeople" className="text-sm font-medium">Number of People</label>
          <Input 
            id="numPeople" 
            type="number"
            min="1"
            placeholder="e.g., 1"
            value={numPeople}
            onChange={(e) => setNumPeople(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="amountPaid" className="text-sm font-medium">Amount Paid ({currencySymbol})</label>
          <Input 
            id="amountPaid" 
            type="number" 
            placeholder="e.g., 40.00"
            value={amountPaid}
            onChange={(e) => setAmountPaid(e.target.value)}
            />
        </div>
      </div>
      
      <AnimatePresence>
        {totalFare > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="bg-gray-800 border-purple-500/50">
              <CardContent className="p-6">
                <div className="flex justify-between items-center text-lg">
                  <span className="font-medium text-gray-300">Total Fare:</span>
                  <span className="font-bold text-2xl text-purple-400">{currencySymbol}{totalFare.toFixed(2)}</span>
                </div>
                {change !== null && (
                  <div className="mt-4 flex justify-between items-center text-lg border-t border-gray-700 pt-4">
                    <span className="font-medium text-gray-300">Change Owed:</span>
                    <span className="font-bold text-2xl text-green-400">{currencySymbol}{change.toFixed(2)}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FareCalculator;
