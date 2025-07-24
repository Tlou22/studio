
'use client';

import { useState, useEffect } from 'react';
import { planRoute, type PlanRouteOutput } from '@/ai/flows/plan-route-flow';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, Route, AlertTriangle, Wand2, Footprints, LocateFixed, Share2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSettings } from '@/context/SettingsContext';
import { useToast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';


type LocationStatus = 'idle' | 'loading' | 'success' | 'error';

interface MultiHopRoutePlannerProps {
  availableDestinations: string[];
  allFares: any[]; 
}

const MultiHopRoutePlanner = ({ availableDestinations }: MultiHopRoutePlannerProps) => {
  const [plan, setPlan] = useState<PlanRouteOutput | null>(null);
  const [isPlanning, setIsPlanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('idle');
  const [locationError, setLocationError] = useState<string | null>(null);
  
  const [destination, setDestination] = useState('');
  const [open, setOpen] = useState(false);

  const { currencySymbol } = useSettings();
  const { toast } = useToast();

  useEffect(() => {
    handleGetUserLocation();
  }, []);

  const handleGetUserLocation = () => {
    setLocationStatus('loading');
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setLocationStatus('success');
      },
      (error) => {
        console.error("Geolocation error:", error);
        setLocationStatus('error');
        let message = 'Could not get your location.';
        if (error.code === error.PERMISSION_DENIED) {
            message = 'Location access was denied. Please enable it in your browser settings to use this feature.';
        }
        setLocationError(message);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const onSubmit = async () => {
    if (!userLocation) {
        toast({
            variant: 'destructive',
            title: 'Location Required',
            description: 'Could not get your current location. Please allow location access and try again.',
        });
        return;
    }
     if (!destination) {
      toast({
        variant: "destructive",
        title: "Destination Required",
        description: "Please select a destination from the list.",
      });
      return;
    }

    setIsPlanning(true);
    setPlan(null);
    setError(null);

    try {
      const result = await planRoute({
        startLat: userLocation.lat,
        startLng: userLocation.lng,
        end: destination,
      });
      setPlan(result);
      if (!result.isPossible && result.reason) {
        setError(result.reason);
      }
    } catch (e) {
      console.error('Error planning route:', e);
      const errorMessage = e instanceof Error ? e.message : 'An unexpected error occurred.';
      setError(errorMessage);
    } finally {
      setIsPlanning(false);
    }
  };

  const handleShare = async () => {
    // Generate a fallback message if the AI didn't provide one
    const getShareMessage = (): string | null => {
        if (plan?.shareableMessage) {
            return plan.shareableMessage;
        }
        if (plan?.isPossible && destination) {
            const viaRanks = plan.plan.map(p => p.from).filter(name => !name.toLowerCase().includes('current location'));
            const viaText = viaRanks.length > 0 ? ` My route is via ${viaRanks.join(', then ')}.` : '';
            return `Hi! Just letting you know my taxi journey. I'm going from my current location to ${destination}.${viaText}`;
        }
        return null;
    }
    
    const messageToShare = getShareMessage();

    if (!messageToShare) {
        toast({
            variant: 'destructive',
            title: 'Nothing to Share',
            description: 'A shareable message could not be generated for this route.',
        });
        return;
    }

    // Check if the Web Share API is supported by the browser/webview
    if (!navigator.share) {
        toast({
            variant: 'destructive',
            title: 'Sharing Not Available',
            description: 'Your browser or app does not support this feature.',
        });
        return;
    }

    try {
        await navigator.share({
            title: 'My Taxi Route',
            text: messageToShare,
        });
    } catch (error) {
        console.error('Error sharing:', error);
        // User might have cancelled the share dialog, so we don't always show an error.
        if (error instanceof Error && error.name !== 'AbortError') {
             toast({
              variant: 'destructive',
              title: 'Sharing Failed',
              description: 'Could not open the share dialog.',
            });
        }
    }
  };

  const renderPlan = () => {
    if (!plan) return null;

    if (!plan.isPossible) {
      return (
        <Alert variant="destructive" className="mt-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Route Not Found</AlertTitle>
          <AlertDescription>{plan.reason || 'The AI could not find a route with the available community data.'}</AlertDescription>
        </Alert>
      );
    }

    const totalFare = plan.plan.reduce((acc, step) => {
        if(step.fare) {
            const fareNumber = parseFloat(step.fare.replace(/[^0-9.-]+/g,""));
            if(!isNaN(fareNumber)) {
                return acc + fareNumber;
            }
        }
        return acc;
    }, 0);

    return (
      <Card className="mt-6 bg-primary/5 border-primary/20">
        <CardHeader className="flex flex-row items-start justify-between">
          <CardTitle>Your Route Plan</CardTitle>
           {plan.isPossible && (
            <Button variant="outline" size="sm" onClick={handleShare}>
              <Share2 className="mr-2 h-4 w-4" />
              Share Ride
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <ol className="relative border-l border-primary/30 space-y-6 ml-2">
            {plan.plan.map((step, index) => (
              <li key={step.step} className="ml-6">
                <span className="absolute flex items-center justify-center w-8 h-8 bg-primary rounded-full -left-4 ring-4 ring-background text-primary-foreground">
                  {step.step}
                </span>
                <div className="ml-4">
                  <h3 className="font-semibold">{step.instruction}</h3>
                  <div className="text-sm text-muted-foreground mt-1 flex items-center flex-wrap gap-x-4 gap-y-1">
                      <div className="flex items-center gap-1">
                        <Footprints className="h-4 w-4" />
                        <span>From: {step.from}</span>
                      </div>
                      <div className="flex items-center gap-1">
                         <Route className="h-4 w-4" />
                        <span>To: {step.to}</span>
                      </div>
                      {step.fare && (
                        <div className="flex items-center gap-1 font-mono">
                            <span>Fare: {currencySymbol}{parseFloat(step.fare).toFixed(2)}</span>
                        </div>
                      )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
          {totalFare > 0 && (
             <div className="pt-4 border-t border-primary/20 text-right">
                <p className="font-bold text-lg">Estimated Total Fare: <span className="text-primary">{currencySymbol}{totalFare.toFixed(2)}</span></p>
             </div>
          )}
        </CardContent>
      </Card>
    );
  };
  
  const isFormDisabled = isPlanning || locationStatus !== 'success';
  
  const handleSelectDestination = (destinationName: string) => {
    setDestination(destinationName);
    setOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className='p-3 rounded-md bg-muted/50 flex items-center justify-between'>
            <div className='flex items-center gap-2 text-sm'>
                <LocateFixed className='h-5 w-5 text-primary' />
                <span className='font-medium'>Starting From:</span>
                {locationStatus === 'loading' && <span className='text-muted-foreground'>Getting your location...</span>}
                {locationStatus === 'success' && <span className='text-muted-foreground'>Your current location</span>}
                {locationStatus === 'error' && <span className='text-destructive'>Location unavailable</span>}
            </div>
            {locationStatus === 'error' && <Button type="button" variant="ghost" size="sm" onClick={handleGetUserLocation}>Retry</Button>}
        </div>

        {locationError && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Location Error</AlertTitle>
                <AlertDescription>{locationError}</AlertDescription>
            </Alert>
        )}

        <div>
            <label className="text-sm font-medium">To</label>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        className="w-full justify-between mt-1"
                        disabled={isFormDisabled || availableDestinations.length === 0}
                    >
                        {destination || "Select destination..."}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                   <Command>
                        <CommandInput placeholder="Search destination..." />
                        <CommandList>
                            <CommandEmpty>No destinations found.</CommandEmpty>
                            <CommandGroup>
                                {availableDestinations.map((d) => (
                                    <CommandItem
                                        key={d}
                                        value={d}
                                        onSelect={(currentValue) => {
                                            setDestination(currentValue === destination ? "" : currentValue);
                                            setOpen(false);
                                        }}
                                    >
                                        <Check
                                            className={cn(
                                                "mr-2 h-4 w-4",
                                                destination === d ? "opacity-100" : "opacity-0"
                                            )}
                                        />
                                        {d}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
        </div>
        
        <Button onClick={onSubmit} disabled={isFormDisabled} className="w-full md:w-auto">
          {isPlanning ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Planning...
            </>
          ) : (
            <>
              <Wand2 className="mr-2 h-4 w-4" />
              Generate Plan
            </>
          )}
        </Button>
      </div>

      {error && !plan?.isPossible && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>An Error Occurred</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      {isPlanning && (
        <div className="flex flex-col items-center justify-center text-center p-8 bg-muted rounded-lg mt-6">
            <Loader2 className="h-12 w-12 animate-spin text-primary mb-4"/>
            <p className="text-lg font-semibold">The AI is planning your route...</p>
            <p className="text-muted-foreground">This may take a moment.</p>
        </div>
      )}

      {renderPlan()}
    </div>
  );
};

export default MultiHopRoutePlanner;
