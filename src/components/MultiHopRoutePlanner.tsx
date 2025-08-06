
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, Route, AlertTriangle, Wand2, Footprints, LocateFixed, Search, BellRing, BellOff } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSettings } from '@/context/SettingsContext';
import { useToast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { getDistance } from '@/lib/utils';
import useSound from 'use-sound';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { findRoute, type AlgorithmicPlan } from '@/lib/route-planner';


type LocationStatus = 'idle' | 'loading' | 'success' | 'error';

interface MultiHopRoutePlannerProps {
  availableDestinations: string[];
  allFares: any[]; 
}

const MultiHopRoutePlanner = ({ availableDestinations, allFares }: MultiHopRoutePlannerProps) => {
  const [plan, setPlan] = useState<AlgorithmicPlan | null>(null);
  const [isPlanning, setIsPlanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('idle');
  const [locationError, setLocationError] = useState<string | null>(null);
  
  const [destination, setDestination] = useState('');
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [isProximityAlertEnabled, setIsProximityAlertEnabled] = useState(false);
  const [proximityDistance, setProximityDistance] = useState(500); // Default to 500m
  const [wasAlertEnabledForPlan, setWasAlertEnabledForPlan] = useState(false);
  const [notificationShown, setNotificationShown] = useState(false);

  const { currencySymbol } = useSettings();
  const { toast } = useToast();
  const locationWatcherId = useRef<number | null>(null);

  const [playAlertSound, { stop: stopAlertSound }] = useSound('/audio/alert.mp3', {
    soundEnabled: typeof window !== 'undefined'
  });

  const handleGetUserLocation = useCallback(() => {
    setLocationStatus('loading');
    setLocationError(null);
    if (navigator.geolocation) {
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
    } else {
        setLocationStatus('error');
        setLocationError("Geolocation is not supported by this browser.");
    }
  }, []);

  useEffect(() => {
    handleGetUserLocation();

    return () => {
      if (locationWatcherId.current) {
        navigator.geolocation.clearWatch(locationWatcherId.current);
      }
      stopAlertSound();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  const startProximityWatcher = (destinationName: string, alertDistance: number) => {
    if (locationWatcherId.current) {
      navigator.geolocation.clearWatch(locationWatcherId.current);
    }
    
    const finalStep = plan?.plan[plan.plan.length-1];
    if (!finalStep || !finalStep.lat || !finalStep.lng) {
      console.warn("Could not find coordinates for destination:", destinationName);
      return;
    }
    const destCoords = { lat: finalStep.lat, lng: finalStep.lng };

    locationWatcherId.current = navigator.geolocation.watchPosition(
      (position) => {
        const currentLat = position.coords.latitude;
        const currentLng = position.coords.longitude;
        const distance = getDistance(currentLat, currentLng, destCoords.lat, destCoords.lng);

        if (distance < alertDistance && !notificationShown) {
          toast({
            variant: "success",
            title: "Approaching Destination!",
            description: `You are now less than ${alertDistance}m away from ${destinationName}.`,
            duration: 10000,
          });
          playAlertSound();
          setNotificationShown(true);
          if (locationWatcherId.current) {
            navigator.geolocation.clearWatch(locationWatcherId.current);
            locationWatcherId.current = null;
          }
        }
      },
      (error) => {
        console.error("Error watching position:", error);
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
    );
  };


  const onSubmit = () => {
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
    setNotificationShown(false);
    setWasAlertEnabledForPlan(isProximityAlertEnabled);

    // This is now an instantaneous, non-async call
    try {
        const result = findRoute({
            allFares,
            startLat: userLocation.lat,
            startLng: userLocation.lng,
            end: destination,
        });
        
        setTimeout(() => {
            setPlan(result);
            if (!result.isPossible && result.reason) {
                setError(result.reason);
            } else if (result.isPossible && isProximityAlertEnabled) {
                startProximityWatcher(destination, proximityDistance);
            }
            setIsPlanning(false);
        }, 500); // Simulate a short planning time for better UX
    } catch (e) {
        console.error("Route planning failed:", e);
        const errorMessage = e instanceof Error ? e.message : "An unexpected error occurred during planning.";
        setError(errorMessage);
        setIsPlanning(false);
    }
  };

  const renderPlan = () => {
    if (!plan) return null;

    if (!plan.isPossible) {
      return (
        <Alert variant="destructive" className="mt-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Route Not Found</AlertTitle>
          <AlertDescription>{plan.reason || 'A route could not be found with the available community data.'}</AlertDescription>
        </Alert>
      );
    }

    const totalFare = plan.plan.reduce((acc, step) => {
        return acc + (step.fare || 0);
    }, 0);

    return (
      <Card className="mt-6 bg-primary/5 border-primary/20">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Your Route Plan</CardTitle>
          {wasAlertEnabledForPlan && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <BellRing className="h-4 w-4 text-green-500" />
              <span>Proximity Alert Active</span>
            </div>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <ol className="relative border-l border-primary/30 space-y-6 ml-2">
            {plan.plan.map((step, index) => (
              <li key={step.step} className="ml-6">
                <span className="absolute flex items-center justify-center w-8 h-8 bg-primary rounded-full -left-4 ring-4 ring-background text-primary-foreground">
                  {step.step}
                </span>
                <div className="pl-4 pt-1.5 flex flex-col gap-3">
                  <h3 className="font-semibold break-words">{step.instruction}</h3>
                  <div className="space-y-2">
                    <div className="text-sm text-muted-foreground flex flex-col gap-1">
                        {step.to !== 'Final Destination' && 
                          <div className="flex items-center gap-1">
                              <Footprints className="h-4 w-4" />
                              <span>From: {step.from}</span>
                          </div>
                        }
                        {step.to !== 'Final Destination' && 
                          <div className="flex items-center gap-1">
                          <Route className="h-4 w-4" />
                              <span>To: {step.to}</span>
                          </div>
                        }
                        {step.fare && (
                          <div className="flex items-center gap-1 font-mono">
                              <span>Fare: {currencySymbol}{step.fare.toFixed(2)}</span>
                          </div>
                        )}
                    </div>
                    {step.lat && step.lng && (
                      <Button asChild size="sm" variant="outline" className="w-fit h-auto whitespace-normal text-left">
                          <Link href={`https://maps.google.com/?q=${step.lat},${step.lng}`} target="_blank" rel="noopener noreferrer">
                            <Route className="mr-2 h-4 w-4 flex-shrink-0" />
                            <span>Directions to {step.to === 'Final Destination' ? 'Destination' : step.to}</span>
                          </Link>
                      </Button>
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
  
  const filteredDestinations = availableDestinations.filter(d => 
    d.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
                   <div className="p-2">
                       <div className="relative">
                            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                                placeholder="Search destination..." 
                                className="pl-8" 
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                       </div>
                   </div>
                   <ScrollArea className="h-[200px]">
                        <div className="p-2 space-y-1">
                            {filteredDestinations.length > 0 ? filteredDestinations.map((d) => (
                                <Button
                                    key={d}
                                    variant="ghost"
                                    className="w-full justify-start font-normal"
                                    onClick={() => {
                                        setDestination(d);
                                        setOpen(false);
                                        setSearchQuery('');
                                    }}
                                >
                                    {d}
                                </Button>
                            )) : (
                                <p className="p-4 text-center text-sm text-muted-foreground">No destinations found.</p>
                            )}
                        </div>
                   </ScrollArea>
                </PopoverContent>
            </Popover>
        </div>

        <div className="flex items-center space-x-2 rounded-lg border p-3">
          <Switch 
            id="proximity-alert"
            checked={isProximityAlertEnabled}
            onCheckedChange={setIsProximityAlertEnabled}
            disabled={isFormDisabled}
          />
          <Label htmlFor="proximity-alert" className="flex-grow">Enable Proximity Alert</Label>
          {isProximityAlertEnabled ? <BellRing className="h-4 w-4 text-green-500"/> : <BellOff className="h-4 w-4 text-muted-foreground"/>}
        </div>
        
        {isProximityAlertEnabled && (
            <div className="p-4 rounded-md bg-muted/50 space-y-3">
                <div className="flex justify-between items-center">
                    <Label htmlFor="distance-slider">Alert Distance</Label>
                    <span className="text-sm font-medium text-primary">
                        {proximityDistance < 1000 ? `${proximityDistance}m` : `${proximityDistance/1000}km`}
                    </span>
                </div>
                <Slider
                    id="distance-slider"
                    defaultValue={[500]}
                    min={250}
                    max={2000}
                    step={250}
                    onValueChange={(value) => setProximityDistance(value[0])}
                    disabled={isFormDisabled}
                    className="w-full"
                />
            </div>
        )}
        
        <Button onClick={onSubmit} disabled={isFormDisabled} className="w-full md:w-auto bg-primary/80 hover:bg-primary/90">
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

      {error && !isPlanning && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>An Error Occurred</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      {isPlanning && (
        <div className="flex flex-col items-center justify-center text-center p-8 bg-muted rounded-lg mt-6">
            <Loader2 className="h-12 w-12 animate-spin text-primary mb-4"/>
            <p className="text-lg font-semibold">Planning your route...</p>
            <p className="text-muted-foreground">This should be quick.</p>
        </div>
      )}

      {renderPlan()}
    </div>
  );
};

export default MultiHopRoutePlanner;
