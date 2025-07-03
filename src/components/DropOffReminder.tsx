
"use client";

import { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { MapPin, Target, X, Loader2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { useSettings } from '@/context/SettingsContext';

const GoogleDropOffMapPicker = dynamic(() => import('@/components/GoogleDropOffMapPicker'), {
    ssr: false,
    loading: () => <div className="h-[80vh] w-full flex items-center justify-center bg-muted rounded-md"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /> <p className="ml-2">Loading Map...</p></div>
});

const DropOffReminder = () => {
    const { 
        reminderDestination, 
        setReminderDestination, 
        reminderDistance,
        hasLocationPermission 
    } = useSettings();

    const [isSetting, setIsSetting] = useState(false);
    const [isMapsEnabled, setIsMapsEnabled] = useState<boolean | null>(null);
    const { toast } = useToast();

    useState(() => {
        const mapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
        setIsMapsEnabled(!!mapsKey);
    });

    const handleSetDestination = (location: { lat: number; lng: number, name: string }) => {
        setReminderDestination(location);
        setIsSetting(false);
        toast({ title: "Reminder Set!", description: `We'll alert you when you're near ${location.name}`});
    };

    const handleCancel = () => {
        setReminderDestination(null);
        toast({ title: "Reminder Cancelled" });
    }

    const renderContent = () => {
        if (isMapsEnabled === false) {
            return (
                <div className="text-center space-y-4 py-8">
                     <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Map Feature Disabled</AlertTitle>
                        <AlertDescription>
                           This feature is unavailable. Please configure your Google Maps API key in your environment variables.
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
        
        if (isSetting) {
             return <div className="h-[80vh]"><GoogleDropOffMapPicker onLocationSelect={handleSetDestination} /></div>;
        }

        if (reminderDestination) {
            return (
                 <div className="text-center space-y-6 py-8">
                    <div>
                        <p className="text-sm text-muted-foreground">Destination Set</p>
                        <h4 className="text-xl font-semibold text-primary break-words">{reminderDestination?.name}</h4>
                    </div>
                    <div className="relative">
                        <AnimatePresence>
                            <motion.div
                                key={Math.round(reminderDistance ?? 0)}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.3 }}
                                className="text-6xl font-bold"
                            >
                                {reminderDistance !== null ? `${(reminderDistance / 1000).toFixed(2)} km` : <Loader2 className="h-12 w-12 mx-auto animate-spin" />}
                            </motion.div>
                        </AnimatePresence>
                        <p className="text-muted-foreground mt-1">Remaining Distance</p>
                    </div>
                    <Button variant="destructive" onClick={handleCancel}>
                        <X className="mr-2 h-5 w-5" /> Cancel Reminder
                    </Button>
                </div>
            );
        }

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
                <Button size="lg" onClick={() => setIsSetting(true)} disabled={!isMapsEnabled}>
                    <MapPin className="mr-2 h-5 w-5" /> Set Drop-Off Point
                </Button>
            </div>
        );
    };

    return <div className="min-h-[300px] flex flex-col justify-center">{renderContent()}</div>;
};

export default DropOffReminder;
