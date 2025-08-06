
"use client";

import { useState, useEffect, useRef } from 'react';
import { useSettings } from '@/context/SettingsContext';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { motion, AnimatePresence, useMotionValue, useTransform, animate } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { Minus, Plus, RefreshCcw, MessageSquare } from "lucide-react";
import Link from 'next/link';
import { cn } from '@/lib/utils';

const FareCalculator = () => {
  const [farePerPerson, setFarePerPerson] = useState('');
  const [numPeople, setNumPeople] = useState(1);
  const [amountPaid, setAmountPaid] = useState('');
  
  const [totalFare, setTotalFare] = useState<number | null>(null);
  const [change, setChange] = useState<number | null>(null);

  const [isCalculated, setIsCalculated] = useState(false);
  const [errors, setErrors] = useState<{ fare?: boolean; paid?: boolean }>({});

  const { currencySymbol } = useSettings();
  const { toast } = useToast();
  const successSoundRef = useRef<HTMLAudioElement | null>(null);

  const animatedTotal = useMotionValue(0);
  const displayTotal = useTransform(animatedTotal, (latest) => `${currencySymbol}${latest.toFixed(2)}`);
  const animatedChange = useMotionValue(0);
  const displayChange = useTransform(animatedChange, (latest) => `${currencySymbol}${latest.toFixed(2)}`);
  
  useEffect(() => {
    if (totalFare !== null) {
        animate(animatedTotal, totalFare, { duration: 0.5, ease: "easeOut" });
    }
    if (change !== null) {
        setTimeout(() => {
            animate(animatedChange, change, { duration: 0.7, ease: "easeOut" });
        }, 100);
    }
  }, [totalFare, change, animatedTotal, animatedChange]);

  useEffect(() => {
    if (typeof window !== "undefined") {
        successSoundRef.current = new Audio('/audio/cash.mp3');
        // Preload the audio
        successSoundRef.current.load();
    }
  }, []);

  const handleCalculate = () => {
    setErrors({});
    const fare = parseFloat(farePerPerson);
    const paid = parseFloat(amountPaid);

    if (isNaN(fare) || fare <= 0) {
      toast({ title: "Invalid Fare", description: "Please enter a positive fare per person.", variant: "destructive" });
      setErrors({ fare: true });
      return;
    }
    if (isNaN(paid) || paid <= 0) {
      toast({ title: "Invalid Amount", description: "Please enter a positive amount paid.", variant: "destructive" });
      setErrors({ paid: true });
      return;
    }

    const calculatedTotal = fare * numPeople;
    
    if (paid < calculatedTotal) {
      toast({
        title: "Insufficient Amount",
        description: `The amount paid (${currencySymbol}${paid.toFixed(2)}) is less than the total fare (${currencySymbol}${calculatedTotal.toFixed(2)}).`,
        variant: "destructive"
      });
      setErrors({ paid: true });
      setTotalFare(calculatedTotal);
      setChange(null);
      setIsCalculated(false);
      animatedTotal.set(0);
      animatedChange.set(0);
      return;
    }

    const calculatedChange = paid - calculatedTotal;
    setTotalFare(calculatedTotal);
    setChange(calculatedChange);
    setIsCalculated(true);
    
    if (successSoundRef.current) {
        successSoundRef.current.play().catch(e => console.error("Could not play sound:", e));
    }
    if (navigator.vibrate) {
      navigator.vibrate(200);
    }
  };

  const handleNextCalculation = () => {
    setIsCalculated(false);
    setFarePerPerson('');
    setAmountPaid('');
    setNumPeople(1);
    setTotalFare(null);
    setChange(null);
    setErrors({});
    animatedTotal.set(0);
    animatedChange.set(0);
  };
  
  const handlePeopleChange = (amount: number) => {
    setNumPeople(prev => Math.max(1, prev + amount));
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }
  };

  const denominations = [10, 20, 50, 100, 200];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Column: Inputs */}
        <div className="space-y-4 p-4 rounded-lg bg-accent-green/10 border border-accent-green/30">
          <div>
            <label htmlFor="farePerPerson" className="text-sm font-medium">Fare per Person ({currencySymbol})</label>
            <Input 
              id="farePerPerson" 
              type="number" 
              placeholder="e.g., 15.50"
              value={farePerPerson}
              onChange={(e) => {
                setFarePerPerson(e.target.value);
                if (errors.fare) setErrors(p => ({ ...p, fare: false }));
              }}
              disabled={isCalculated}
              className={cn("mt-1", errors.fare && "ring-2 ring-offset-2 ring-destructive focus-visible:ring-destructive")}
            />
          </div>

          <div>
            <label htmlFor="amountPaid" className="text-sm font-medium">Money You're Giving ({currencySymbol})</label>
            <Input 
              id="amountPaid" 
              type="number" 
              placeholder="e.g., 50.00"
              value={amountPaid}
              onChange={(e) => {
                setAmountPaid(e.target.value);
                if (errors.paid) setErrors(p => ({ ...p, paid: false }));
              }}
              disabled={isCalculated}
              className={cn("mt-1", errors.paid && "ring-2 ring-offset-2 ring-destructive focus-visible:ring-destructive")}
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {denominations.map((denom) => (
                <Button
                  key={denom}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isCalculated}
                  onClick={() => {
                      setAmountPaid(String(denom));
                      if (errors.paid) setErrors(p => ({ ...p, paid: false }));
                      if (navigator.vibrate) navigator.vibrate(50);
                  }}
                  className="flex-grow sm:flex-grow-0"
                >
                  {currencySymbol}{denom}
                </Button>
              ))}
            </div>
          </div>

           <div>
              <label className="text-sm font-medium">Number of People</label>
              <div className="flex items-center gap-4 mt-1">
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={() => handlePeopleChange(-1)}
                  disabled={isCalculated || numPeople <= 1}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="text-2xl font-bold w-12 text-center">{numPeople}</span>
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={() => handlePeopleChange(1)}
                  disabled={isCalculated}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
          </div>
        </div>

        {/* Right Column: Actions & Results */}
        <div className="flex flex-col space-y-4">
            {!isCalculated ? (
                <Button onClick={handleCalculate} size="lg" className="w-full bg-accent-green hover:bg-accent-green/90 text-primary-foreground">
                    Calculate Fare
                </Button>
            ) : (
                <div className="flex flex-col gap-4">
                    <Button onClick={handleNextCalculation} size="lg" className="w-full bg-accent-green hover:bg-accent-green/90 text-primary-foreground">
                        <RefreshCcw className="mr-2 h-4 w-4" />
                        Next Calculation
                    </Button>
                     <AnimatePresence>
                        <motion.div
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          transition={{ duration: 0.3 }}
                          className="flex-grow space-y-3"
                        >
                          <Card className="bg-primary/10 border-primary/20 h-full">
                            <CardContent className="p-4 space-y-3">
                              <div className="flex justify-between items-center text-lg">
                                <span className="font-medium text-muted-foreground">Total Fare:</span>
                                <motion.span className="font-bold text-xl text-primary tabular-nums">
                                    {displayTotal}
                                </motion.span>
                              </div>
                              
                              {change !== null && (
                                <div className="flex justify-between items-center text-lg border-t border-border pt-3">
                                  <span className="font-medium text-muted-foreground">Change Owed:</span>
                                   <motion.span className="font-bold text-xl text-accent-green tabular-nums">
                                    {displayChange}
                                   </motion.span>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                           <div className="flex flex-col gap-2">
                                {totalFare !== null && (
                                    <Button asChild variant="outline">
                                        <Link href={`/messenger?text=${encodeURIComponent(`Total Fare: ${currencySymbol}${totalFare.toFixed(2)}`)}`}>
                                            <MessageSquare className="mr-2 h-4 w-4" /> Display Total Fare
                                        </Link>
                                    </Button>
                                )}
                                {change !== null && (
                                     <Button asChild variant="outline">
                                        <Link href={`/messenger?text=${encodeURIComponent(`Change Owed: ${currencySymbol}${change.toFixed(2)}`)}`}>
                                           <MessageSquare className="mr-2 h-4 w-4" /> Display Change
                                        </Link>
                                    </Button>
                                )}
                            </div>
                        </motion.div>
                    </AnimatePresence>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default FareCalculator;
