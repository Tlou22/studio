
"use client";

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { MapPin, Target, X, Loader2, AlertTriangle, BellOff, Star, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { useSettings } from '@/context/SettingsContext';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from '@/components/ui/input';
import { 
    type FavoriteLocation,
    getAllFavoriteLocations,
    saveFavoriteLocation,
    deleteFavoriteLocation
} from '@/lib/idb';


const GoogleDropOffMapPicker = dynamic(() => import('@/components/GoogleDropOffMapPicker'), {
    ssr: false,
    loading: () => <div className="h-[80vh] w-full flex items-center justify-center bg-muted rounded-md"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /> <p className="ml-2">Loading Map...</p></div>
});

const DropOffReminder = () => {
    const { 
        reminderDestination, 
        setReminderDestination, 
        reminderDistance,
        hasLocationPermission,
        alertRadius,
        setAlertRadius,
    } = useSettings();

    const [isSetting, setIsSetting] = useState(false);
    const [isMapsEnabled, setIsMapsEnabled] = useState<boolean | null>(null);
    const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | null>(null);
    const { toast } = useToast();
    const [favorites, setFavorites] = useState<FavoriteLocation[]>([]);
    const [isSaveFavoriteOpen, setIsSaveFavoriteOpen] = useState(false);
    const [favoriteName, setFavoriteName] = useState("");

    const loadFavorites = useCallback(async () => {
        try {
            const favs = await getAllFavoriteLocations();
            setFavorites(favs);
        } catch (e) {
            console.error("Could not load favorites:", e);
            toast({ title: "Error", description: "Could not load saved locations.", variant: "destructive" });
        }
    }, [toast]);

    useEffect(() => {
        const mapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
        setIsMapsEnabled(!!mapsKey);
        if ('Notification' in window) {
            setNotificationPermission(Notification.permission);
        }
        loadFavorites();
    }, [loadFavorites]);

    const handleSetDestination = (location: { lat: number; lng: number, name: string }) => {
        setReminderDestination(location);
        setIsSetting(false);
        toast({ 
            variant: "success",
            title: "Reminder Set!", 
            description: (
                <>
                    <p>We'll alert you when you're near {location.name}.</p>
                    <p className="font-semibold mt-2">For the reminder to work, please keep the app open.</p>
                </>
            ),
            duration: 8000,
        });
    };
    
    const handleSetDestinationFromFavorite = (fav: FavoriteLocation) => {
        handleSetDestination({ lat: fav.lat, lng: fav.lng, name: fav.name });
    };

    const handleCancel = () => {
        setReminderDestination(null);
        toast({ title: "Reminder Cancelled" });
    }

    const handleSetReminderClick = async () => {
        if (!isMapsEnabled) return;
        
        if ('Notification' in window) {
            if (Notification.permission === 'denied') {
            } else if (Notification.permission !== 'granted') {
                const permission = await Notification.requestPermission();
                setNotificationPermission(permission);
                if (permission !== 'granted') {
                    toast({
                        title: "Notifications Disabled",
                        description: "You won't receive a system notification, but the in-app alert will still work."
                    });
                }
            }
        }
        setIsSetting(true);
    };

    const handleSaveFavorite = async () => {
        if (!reminderDestination || !favoriteName.trim()) {
            toast({ title: "Invalid Name", description: "Please provide a name for the location.", variant: "destructive" });
            return;
        }
        
        if (favorites.some(f => f.name.toLowerCase() === favoriteName.trim().toLowerCase())) {
            toast({ title: "Duplicate Name", description: "A favorite with this name already exists.", variant: "destructive" });
            return;
        }

        const newFavorite: FavoriteLocation = {
            id: Date.now().toString(),
            name: favoriteName.trim(),
            lat: reminderDestination.lat,
            lng: reminderDestination.lng,
        };

        try {
            await saveFavoriteLocation(newFavorite);
            toast({ variant: "success", title: "Favorite Saved!", description: `"${newFavorite.name}" has been added.` });
            setFavoriteName("");
            setIsSaveFavoriteOpen(false);
            loadFavorites();
        } catch (e) {
            console.error("Error saving favorite:", e);
            toast({ title: "Error", description: "Could not save the location.", variant: "destructive" });
        }
    };
    
    const handleDeleteFavorite = async (id: string) => {
        try {
            await deleteFavoriteLocation(id);
            toast({ title: "Favorite Removed" });
            loadFavorites();
        } catch(e) {
            console.error("Error deleting favorite:", e);
            toast({ title: "Error", description: "Could not remove the location.", variant: "destructive" });
        }
    };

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
                    <div className="flex items-center justify-center gap-4">
                        <Button variant="destructive" onClick={handleCancel}>
                            <X className="mr-2 h-5 w-5" /> Cancel Reminder
                        </Button>
                        <Dialog open={isSaveFavoriteOpen} onOpenChange={setIsSaveFavoriteOpen}>
                            <DialogTrigger asChild>
                                <Button variant="outline">
                                    <Star className="mr-2 h-5 w-5" /> Save as Favorite
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Save Location</DialogTitle>
                                    <DialogDescription>Give this location a name to easily set a reminder for it later.</DialogDescription>
                                </DialogHeader>
                                <div className="grid gap-4 py-4">
                                    <Label htmlFor="fav-name">Favorite Name</Label>
                                    <Input id="fav-name" value={favoriteName} onChange={(e) => setFavoriteName(e.target.value)} placeholder="e.g., Home, Work" />
                                </div>
                                <DialogFooter>
                                    <Button variant="ghost" onClick={() => setIsSaveFavoriteOpen(false)}>Cancel</Button>
                                    <Button onClick={handleSaveFavorite}>Save Favorite</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>
            );
        }

        return (
            <div className="space-y-8">
                <div className="text-center space-y-4">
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
                     {notificationPermission === 'denied' && (
                        <Alert variant="destructive">
                            <BellOff className="h-4 w-4" />
                            <AlertTitle>Notifications Blocked</AlertTitle>
                            <AlertDescription>
                                To receive system notifications, please enable them for this site in your browser settings. You will still receive the in-app alert.
                            </AlertDescription>
                        </Alert>
                    )}
                    <Button size="lg" onClick={handleSetReminderClick} disabled={!isMapsEnabled}>
                        <MapPin className="mr-2 h-5 w-5" /> Set Drop-Off Point
                    </Button>
                </div>
                
                <div className="space-y-4 pt-4 border-t">
                    <h4 className="text-lg font-semibold text-center">Settings & Favorites</h4>
                    <div className="max-w-md mx-auto space-y-4">
                         <div>
                            <Label htmlFor="alert-radius" className="text-sm">Alert Distance: {alertRadius}m</Label>
                            <Slider
                                id="alert-radius"
                                min={200}
                                max={1000}
                                step={50}
                                value={[alertRadius]}
                                onValueChange={(value) => setAlertRadius(value[0])}
                                className="mt-2"
                            />
                        </div>

                        {favorites.length > 0 && (
                            <div className="space-y-2">
                                <Label>Quick Set from Favorites</Label>
                                <div className="flex flex-col gap-2">
                                {favorites.map(fav => (
                                    <div key={fav.id} className="group flex items-center gap-2">
                                        <Button
                                            variant="outline"
                                            className="flex-grow justify-start"
                                            onClick={() => handleSetDestinationFromFavorite(fav)}
                                        >
                                            <Star className="mr-2 h-4 w-4 text-yellow-400" />
                                            {fav.name}
                                        </Button>
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-9 w-9 opacity-0 group-hover:opacity-100 transition-opacity text-destructive"
                                            onClick={() => handleDeleteFavorite(fav.id)}
                                            title={`Delete ${fav.name}`}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    return <div className="min-h-[300px] flex flex-col justify-center">{renderContent()}</div>;
};

export default DropOffReminder;
