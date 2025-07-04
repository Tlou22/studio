'use client';

import { useState, useEffect, useCallback } from 'react';
import { GoogleMap, useJsApiLoader, Marker, InfoWindow } from '@react-google-maps/api';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from "firebase/firestore";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, MapPin, Send, AlertTriangle } from 'lucide-react';
import { getAuthenticatedUser } from '@/lib/firebase';
import { useSettings } from '@/context/SettingsContext';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import dynamic from 'next/dynamic';

const GoogleDropOffMapPicker = dynamic(() => import('@/components/GoogleDropOffMapPicker'), {
    ssr: false,
    loading: () => <div className="h-full w-full flex items-center justify-center bg-muted rounded-md"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /> <p className="ml-2">Loading Map...</p></div>
});

interface Rank {
  id: string;
  name: string;
  lat: number;
  lng: number;
  routes: { to: string; fare: number }[];
}

const formSchema = z.object({
    name: z.string().min(2, 'Please enter a rank name.'),
    to: z.string().optional(),
    fare: z.coerce.number().optional(),
});

const RankFinder = () => {
    const { isLoaded, loadError } = useJsApiLoader({
        id: 'google-map-script-rank-finder',
        googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
        libraries: ["places"],
    });

    const [ranks, setRanks] = useState<Rank[]>([]);
    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [selectedRank, setSelectedRank] = useState<Rank | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [center, setCenter] = useState({ lat: -25.747868, lng: 28.229271 }); // Default to Pretoria

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [pinnedLocation, setPinnedLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [isSubmitMapOpen, setIsSubmitMapOpen] = useState(false);
    const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false);

    const { toast } = useToast();
    const { currencySymbol } = useSettings();
    const isMapsEnabled = !!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: { name: '', to: '', fare: undefined },
    });

    useEffect(() => {
        if (!db) {
            setIsLoading(false);
            return;
        }
        const fetchRanks = async () => {
            try {
                const q = query(collection(db, "communityFares"), where("lat", "!=", null), where("lng", "!=", null));
                const querySnapshot = await getDocs(q);
                
                const faresData: any[] = [];
                querySnapshot.forEach((doc) => faresData.push({ id: doc.id, ...doc.data() }));

                const rankMap = new Map<string, Rank>();

                for (const fare of faresData) {
                    if (!fare.lat || !fare.lng || !fare.notes) continue;
                    const rankIdentifier = `${fare.lat.toFixed(4)},${fare.lng.toFixed(4)}`;
                    if (!rankMap.has(rankIdentifier)) {
                        rankMap.set(rankIdentifier, {
                            id: rankIdentifier,
                            name: fare.notes,
                            lat: fare.lat,
                            lng: fare.lng,
                            routes: [],
                        });
                    }
                    const rank = rankMap.get(rankIdentifier)!;
                    if(fare.to && fare.fare > 0 && fare.to !== 'N/A'){
                        rank.routes.push({ to: fare.to, fare: fare.fare });
                    }
                }
                
                setRanks(Array.from(rankMap.values()));
            } catch (error) {
                console.error("Error fetching ranks:", error);
                toast({
                    title: "Error",
                    description: "Could not fetch rank data from Firestore.",
                    variant: "destructive",
                });
            } finally {
                setIsLoading(false);
            }
        };
        fetchRanks();
    }, [toast]);
    
    const onMapLoad = useCallback((map: google.maps.Map) => {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const loc = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                };
                setUserLocation(loc);
                setCenter(loc);
                map.panTo(loc);
                map.setZoom(14);
            },
            () => {
                toast({ title: "Could not get your location.", description: "Map centered on default location.", variant: "destructive" });
            }
        );
    }, [toast]);
    
    async function onSubmit(values: z.infer<typeof formSchema>) {
        if (!pinnedLocation) {
            toast({ title: "Location required", description: "Please pin the rank's location on the map.", variant: "destructive" });
            return;
        }
        setIsSubmitting(true);
        try {
            const user = await getAuthenticatedUser();
            const rankData = {
                from: values.name,
                notes: values.name,
                to: values.to || 'N/A',
                fare: values.fare || 0,
                lat: pinnedLocation.lat,
                lng: pinnedLocation.lng,
                ownerId: user.uid,
                createdAt: serverTimestamp(),
                upvotes: 1,
                downvotes: 0,
                score: 1,
            };
            await addDoc(collection(db, "communityFares"), rankData);

            toast({
                variant: "success",
                title: "Rank Submitted!",
                description: "Thanks for helping the community.",
            });
            
            const newRank: Rank = {
                id: `${pinnedLocation.lat},${pinnedLocation.lng}`,
                name: values.name,
                lat: pinnedLocation.lat,
                lng: pinnedLocation.lng,
                routes: values.to && values.fare ? [{ to: values.to, fare: values.fare }] : [],
            };
            setRanks(prev => [...prev, newRank]);

            form.reset({ name: '', to: '', fare: undefined });
            setPinnedLocation(null);
            setIsSubmitDialogOpen(false);
        } catch (error) {
             console.error("Error during rank submission:", error);
             const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
             toast({
                title: "Submission Error",
                description: `Could not submit the rank. Details: ${errorMessage}`,
                variant: "destructive",
             });
        } finally {
            setIsSubmitting(false);
        }
    }

    if (loadError || !isMapsEnabled) {
         return (
            <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Map Feature Disabled</AlertTitle>
                <AlertDescription>
                    This feature is unavailable. Please configure your Google Maps API key.
                </AlertDescription>
            </Alert>
         );
    }

    if (!isLoaded || isLoading) {
        return <div className="flex justify-center items-center h-96"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    return (
        <div className="relative h-[70vh] w-full rounded-lg overflow-hidden border">
            <GoogleMap
                mapContainerStyle={{ width: '100%', height: '100%' }}
                center={center}
                zoom={12}
                onLoad={onMapLoad}
                options={{ streetViewControl: false, mapTypeControl: false, fullscreenControl: false }}
            >
                {userLocation && <Marker position={userLocation} icon={{ url: '/assets/user_location_dot.svg', scaledSize: new window.google.maps.Size(30, 30) }} title="Your Location" />}
                
                {ranks.map((rank) => (
                    <Marker
                        key={rank.id}
                        position={{ lat: rank.lat, lng: rank.lng }}
                        onClick={() => setSelectedRank(rank)}
                        icon={{ url: '/assets/taxi_rank_pin.svg', scaledSize: new window.google.maps.Size(40, 40) }}
                        title={rank.name}
                    />
                ))}

                {selectedRank && (
                    <InfoWindow
                        position={{ lat: selectedRank.lat, lng: selectedRank.lng }}
                        onCloseClick={() => setSelectedRank(null)}
                    >
                        <div className="p-2 max-w-xs">
                            <h4 className="font-bold text-md text-primary">{selectedRank.name}</h4>
                            {selectedRank.routes.length > 0 ? (
                                <div className="mt-2">
                                    <p className="text-sm font-semibold text-muted-foreground">Known Routes:</p>
                                    <ul className="list-disc list-inside mt-1 text-sm max-h-24 overflow-y-auto">
                                        {selectedRank.routes.map((route, i) => (
                                            <li key={i}>{route.to} ({currencySymbol}{route.fare.toFixed(2)})</li>
                                        ))}
                                    </ul>
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground mt-2">No specific routes submitted from this rank yet.</p>
                            )}
                        </div>
                    </InfoWindow>
                )}
            </GoogleMap>

            <Dialog open={isSubmitDialogOpen} onOpenChange={setIsSubmitDialogOpen}>
                <DialogTrigger asChild>
                    <Button className="absolute bottom-4 right-4 z-10 shadow-lg" size="lg">
                        <MapPin className="mr-2 h-5 w-5" /> Submit New Rank
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Submit a New Taxi Rank</DialogTitle>
                        <DialogDescription>
                            Help others by adding a new rank. You'll need to provide a name and pin its location on the map.
                        </DialogDescription>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            <fieldset disabled={!db || isSubmitting} className="space-y-4">
                                 <FormField control={form.control} name="name" render={({ field }) => (
                                    <FormItem><FormLabel>Rank Name</FormLabel><FormControl><Input placeholder="e.g., Bree Street Rank" {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                
                                <div className="flex items-center space-x-4">
                                    <Dialog open={isSubmitMapOpen} onOpenChange={setIsSubmitMapOpen}>
                                        <DialogTrigger asChild>
                                            <Button type="button" variant="outline">
                                                <MapPin className="mr-2 h-4 w-4" />
                                                {pinnedLocation ? "Location Pinned!" : "Pin Location on Map*"}
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent className="max-w-4xl h-[80vh] p-0 flex flex-col">
                                            <div className="flex-grow min-h-0">
                                                <GoogleDropOffMapPicker onLocationSelect={(loc) => {
                                                    setPinnedLocation({ lat: loc.lat, lng: loc.lng });
                                                    setIsSubmitMapOpen(false);
                                                    toast({ variant: "success", title: "Location Pinned!", description: loc.name });
                                                }} />
                                            </div>
                                        </DialogContent>
                                    </Dialog>
                                     {pinnedLocation && <p className="text-sm text-muted-foreground">Location set!</p>}
                                </div>
                                <p className="text-sm text-muted-foreground pt-2 border-t">Optional: Add a typical route from this rank.</p>
                                 <FormField control={form.control} name="to" render={({ field }) => (
                                    <FormItem><FormLabel>Typical Destination</FormLabel><FormControl><Input placeholder="e.g., Sandton City" {...field} value={field.value ?? ''}/></FormControl><FormMessage /></FormItem>
                                )} />
                                 <FormField control={form.control} name="fare" render={({ field }) => (
                                    <FormItem><FormLabel>Typical Fare ({currencySymbol})</FormLabel><FormControl><Input type="number" step="0.01" placeholder="e.g., 25.00" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                                )} />

                            </fieldset>
                            <DialogFooter>
                                <Button type="submit" disabled={isSubmitting || !db}>
                                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                                    Submit Rank
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default RankFinder;
