
"use client";

import { useState, useEffect, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { MapPin, Target, X, Bell, Loader2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { getDistance } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

const GoogleDropOffMapPicker = dynamic(() => import('@/components/GoogleDropOffMapPicker'), {
    ssr: false,
    loading: () => <div className="h-[80vh] w-full flex items-center justify-center bg-muted rounded-md"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /> <p className="ml-2">Loading Map...</p></div>
});

const ALERT_DISTANCE_METERS = 400;

const DropOffReminder = () => {
    const [status, setStatus] = useState<'idle' | 'setting' | 'tracking' | 'alerting'>('idle');
    const [destination, setDestination] = useState<{ lat: number; lng: number; name: string } | null>(null);
    const [distance, setDistance] = useState<number | null>(null);
    const [hasLocationPermission, setHasLocationPermission] = useState<boolean | null>(null);
    const positionWatcher = useRef<number | null>(null);
    const { toast } = useToast();
    const [isMapsEnabled, setIsMapsEnabled] = useState<boolean | null>(null);

    useEffect(() => {
      const mapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
      console.log('[DropOffReminder DEBUG] NEXT_PUBLIC_GOOGLE_MAPS_API_KEY:', mapsKey);
      setIsMapsEnabled(!!mapsKey);
    }, []);

    const stopWatching = useCallback(() => {
        if (positionWatcher.current !== null) {
            navigator.geolocation.clearWatch(positionWatcher.current);
            positionWatcher.current = null;
        }
    }, []);

    const resetState = useCallback(() => {
        stopWatching();
        setStatus('idle');
        setDestination(null);
        setDistance(null);
    }, [stopWatching]);

    useEffect(() => {
        // cleanup on unmount
        return () => stopWatching();
    }, [stopWatching]);

    useEffect(() => {
        if (status !== 'tracking' || !destination) {
            stopWatching();
            return;
        }

        positionWatcher.current = navigator.geolocation.watchPosition(
            (pos) => {
                setHasLocationPermission(true);
                const newPosition = { lat: pos.coords.latitude, lng: pos.coords.longitude };

                const dist = getDistance(newPosition.lat, newPosition.lng, destination.lat, destination.lng);
                setDistance(dist);

                if (dist <= ALERT_DISTANCE_METERS) {
                    setStatus('alerting');
                    if (navigator.vibrate) {
                        navigator.vibrate([200, 100, 200, 100, 200, 100, 200]);
                    }
                }
            },
            (error) => {
                console.error("Geolocation Error:", error);
                setHasLocationPermission(false);
                setStatus('idle');
                toast({
                    variant: 'destructive',
                    title: 'Location Tracking Error',
                    description: 'Could not track your location. Please ensure location services are enabled.'
                });
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    }, [status, destination, toast, stopWatching]);


    const handleSetDestination = (location: { lat: number; lng: number, name: string }) => {
        setDestination(location);
        setStatus('tracking');
    };

    const renderContent = () => {
        if (isMapsEnabled === false) {
            return (
                <div className="text-center space-y-4 py-8">
                     <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Map Feature Disabled</AlertTitle>
                        <AlertDescription>
                            This feature is unavailable. Create a .env.local file and add your Google Maps API key, then restart the server.
                        </AlertDescription>
                    </Alert>
                </div>
            );
        }
        
        if (isMapsEnabled === null) {
          return (
            <div className="h-full w-full flex items-center justify-center bg-muted rounded-md"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          )
        }

        switch (status) {
            case 'idle':
                return (
                    <div className="text-center space-y-4 py-8">
                        <Target className="mx-auto h-12 w-12 text-primary" />
                        <h3 className="text-2xl font-bold">Never Miss Your Stop</h3>
                        <p className="text-muted-foreground">Set a drop-off point, and we'll alert you when you're getting close.</p>
                        {hasLocationPermission === false && (
                             <Alert variant="destructive">
                                <AlertTitle>Location Permission Needed</AlertTitle>
                                <AlertDescription>
                                    To use this feature, please allow location access in your browser settings.
                                </AlertDescription>
                            </Alert>
                        )}
                        <Button size="lg" onClick={() => setStatus('setting')} disabled={!isMapsEnabled}>
                            <MapPin className="mr-2 h-5 w-5" /> Set Drop-Off Point
                        </Button>
                    </div>
                );
            case 'setting':
                return <div className="h-[80vh]"><GoogleDropOffMapPicker onLocationSelect={handleSetDestination} /></div>;
            case 'tracking':
                return (
                    <div className="text-center space-y-6 py-8">
                        <div>
                            <p className="text-sm text-muted-foreground">Destination Set</p>
                            <h4 className="text-xl font-semibold text-primary break-words">{destination?.name}</h4>
                        </div>
                        <div className="relative">
                            <AnimatePresence>
                                <motion.div
                                    key={Math.round(distance ?? 0)}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    transition={{ duration: 0.3 }}
                                    className="text-6xl font-bold"
                                >
                                    {distance !== null ? `${(distance / 1000).toFixed(2)} km` : <Loader2 className="h-12 w-12 mx-auto animate-spin" />}
                                </motion.div>
                            </AnimatePresence>
                            <p className="text-muted-foreground mt-1">Remaining Distance</p>
                        </div>
                        <Button variant="destructive" onClick={resetState}>
                            <X className="mr-2 h-5 w-5" /> Cancel Reminder
                        </Button>
                    </div>
                );
             case 'alerting':
                return (
                     <div className="fixed inset-0 bg-black/95 text-white flex flex-col items-center justify-center z-50 p-8 text-center">
                        <motion.div
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ type: "spring", stiffness: 260, damping: 20 }}
                            className="space-y-6"
                        >
                            <Bell className="mx-auto h-24 w-24 text-green-400 animate-pulse" />
                            <h2 className="text-4xl md:text-6xl font-bold">Approaching Drop-Off!</h2>
                            <p className="text-xl md:text-2xl text-gray-300">You're almost at <br/> <span className="font-bold">{destination?.name}</span>.</p>
                            <Button size="lg" onClick={resetState} variant="outline" className="bg-transparent text-white border-white/80 hover:bg-white hover:text-black mt-8">
                                Dismiss
                            </Button>
                        </motion.div>
                    </div>
                );
        }
    };

    return <div className="min-h-[300px] flex flex-col justify-center">{renderContent()}</div>;
};

export default DropOffReminder;
