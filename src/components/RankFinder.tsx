
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { GoogleMap, Marker, InfoWindow } from '@react-google-maps/api';
import { getFirebaseServices } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp, deleteDoc, doc, limit, writeBatch, runTransaction } from "firebase/firestore";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Loader2, MapPin, Send, AlertTriangle, ArrowUpRight, Trash2, LocateFixed, Eye, ThumbsUp, ThumbsDown, Map as MapIcon, List, Search, Route } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import dynamic from 'next/dynamic';
import { cn } from '@/lib/utils';
import { getDistance } from '@/lib/utils';
import { useGoogleMapsApi } from '@/context/GoogleMapsApiContext';
import { Separator } from './ui/separator';

const GoogleDropOffMapPicker = dynamic(() => import('@/components/GoogleDropOffMapPicker'), {
    ssr: false,
    loading: () => <div className="h-full w-full flex items-center justify-center bg-muted rounded-md"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /> <p className="ml-2">Loading Map...</p></div>
});

interface Rank {
  id: string; // Composite key of lat,lng
  name: string;
  lat: number;
  lng: number;
  routes: { to: string; fare: number }[];
  sourceDocs: {
    docId: string;
    ownerId: string;
    isRankSubmission: boolean;
    score: number;
    createdAt: any;
  }[];
}

interface RouteSearchResult {
    rank: Rank;
    route: { to: string; fare: number };
}

const formSchema = z.object({
    name: z.string().min(2, 'Please enter a rank name.'),
    lat: z.coerce.number().optional(),
    lng: z.coerce.number().optional(),
});

const { db } = getFirebaseServices();

const RankFinder = () => {
    const { isLoaded, loadError } = useGoogleMapsApi();
    const [isMounted, setIsMounted] = useState(false);

    const [ranks, setRanks] = useState<Rank[]>([]);
    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [selectedRank, setSelectedRank] = useState<Rank | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [center, setCenter] = useState({ lat: -25.747868, lng: 28.229271 }); // Default to Pretoria
    const [map, setMap] = useState<google.maps.Map | null>(null);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [pinnedLocation, setPinnedLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [isSubmitMapOpen, setIsSubmitMapOpen] = useState(false);
    const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false);
    
    const [destination, setDestination] = useState('');
    const [searchResult, setSearchResult] = useState<RouteSearchResult | 'not_found' | null>(null);
    const [isSearching, setIsSearching] = useState(false);
    
    const { user, isAdmin } = useAuth();
    const currentUserId = user?.uid;

    const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
    const [fetchError, setFetchError] = useState<string | null>(null);

    const { toast } = useToast();
    const { currencySymbol } = useSettings();
    const isMapsEnabled = !!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: { name: '', lat: undefined, lng: undefined },
    });

    useEffect(() => {
        const timeoutId = setTimeout(() => setIsMounted(true), 100);
        return () => clearTimeout(timeoutId);
    }, []);

    const fetchRanks = useCallback(async () => {
        if (!db) {
            setFetchError("This feature is unavailable. Please configure Firebase.");
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        try {
            const q = query(collection(db, "communityFares"));
            const querySnapshot = await getDocs(q);
            
            const faresData: any[] = [];
            querySnapshot.forEach((doc) => faresData.push({ id: doc.id, ...doc.data() }));

            const locationGroups = new Map<string, any[]>();
            for (const fare of faresData) {
                if (!fare.lat || !fare.lng || !fare.notes || !fare.ownerId) continue;
                const rankIdentifier = `${fare.lat.toFixed(4)},${fare.lng.toFixed(4)}`;
                if (!locationGroups.has(rankIdentifier)) {
                    locationGroups.set(rankIdentifier, []);
                }
                locationGroups.get(rankIdentifier)!.push(fare);
            }

            const rankMap = new Map<string, Rank>();
            
            for (const [rankIdentifier, docs] of locationGroups.entries()) {
                const nameCounts = new Map<string, { count: number, score: number }>();
                for (const doc of docs) {
                    if (!doc.notes) continue;
                    if (!nameCounts.has(doc.notes)) {
                        nameCounts.set(doc.notes, { count: 0, score: 0 });
                    }
                    const entry = nameCounts.get(doc.notes)!;
                    entry.count++;
                    entry.score += (doc.score || 0);
                }

                if (nameCounts.size === 0) continue;

                let canonicalName = "";
                let maxCount = 0;
                let maxScore = -Infinity;

                for (const [name, { count, score }] of nameCounts.entries()) {
                    if (count > maxCount) {
                        maxCount = count;
                        maxScore = score;
                        canonicalName = name;
                    } else if (count === maxCount) {
                        if (score > maxScore) {
                            maxScore = score;
                            canonicalName = name;
                        }
                    }
                }
                
                const representativeDoc = docs[0];

                const consolidatedRank: Rank = {
                    id: rankIdentifier,
                    name: canonicalName,
                    lat: representativeDoc.lat,
                    lng: representativeDoc.lng,
                    routes: [],
                    sourceDocs: [],
                };

                for (const doc of docs) {
                    consolidatedRank.sourceDocs.push({
                        docId: doc.id,
                        ownerId: doc.ownerId,
                        isRankSubmission: doc.to === 'N/A',
                        score: doc.score || 0,
                        createdAt: doc.createdAt,
                    });

                    if (doc.to && doc.fare > 0 && doc.to !== 'N/A') {
                        if (!consolidatedRank.routes.some(r => r.to.toLowerCase() === doc.to.toLowerCase())) {
                            consolidatedRank.routes.push({ to: doc.to, fare: doc.fare });
                        }
                    }
                }
                rankMap.set(rankIdentifier, consolidatedRank);
            }
            
            setRanks(Array.from(rankMap.values()));
            setFetchError(null);
        } catch (error) {
            console.error("Error fetching ranks:", error);
            setFetchError("Could not load rank data. The database may be configured to require sign-in to view this content.");
        } finally {
            setIsLoading(false);
        }
    }, []);
    
    useEffect(() => {
        fetchRanks();
    }, [fetchRanks]);
    
    const onMapLoad = useCallback((mapInstance: google.maps.Map) => {
        setMap(mapInstance);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
                setUserLocation(loc);
                setCenter(loc);
                mapInstance.panTo(loc);
                mapInstance.setZoom(14);
            },
            () => { toast({ title: "Could not get your location.", description: "Map centered on default location.", variant: "destructive" }); }
        );
    }, [toast]);
    
    const handleFindRoute = () => {
        if (!destination.trim() || !userLocation) {
            toast({
                title: "Information Missing",
                description: "Please enter a destination and ensure location services are enabled.",
                variant: "destructive"
            });
            return;
        }

        setIsSearching(true);
        setSearchResult(null);
        const lowerCaseDestination = destination.trim().toLowerCase();

        let bestMatch: RouteSearchResult | null = null;
        let minDistance = Infinity;

        for (const rank of ranks) {
            const matchingRoute = rank.routes.find(route => route.to.toLowerCase() === lowerCaseDestination);
            if (matchingRoute) {
                const distance = getDistance(userLocation.lat, userLocation.lng, rank.lat, rank.lng);
                if (distance < minDistance) {
                    minDistance = distance;
                    bestMatch = { rank, route: matchingRoute };
                }
            }
        }
        
        setTimeout(() => { // Simulate search time and allow UI to update
            if (bestMatch) {
                setSearchResult(bestMatch);
            } else {
                setSearchResult('not_found');
            }
            setIsSearching(false);
        }, 500);
    };

    const mapRanks = useMemo(() => {
        if (isAdmin) {
            return ranks;
        }
        if (!userLocation) return [];
        return ranks.filter(rank => getDistance(userLocation.lat, userLocation.lng, rank.lat, rank.lng) <= 15000);
    }, [isAdmin, ranks, userLocation]);

    const listRanks = useMemo(() => {
        const ranksWithDistance = ranks.map(rank => ({
            ...rank,
            distance: userLocation ? getDistance(userLocation.lat, userLocation.lng, rank.lat, rank.lng) : null,
        }));

        if (isAdmin) {
            return ranksWithDistance.sort((a, b) => a.name.localeCompare(b.name));
        }

        return ranksWithDistance
            .filter(rank => rank.distance !== null && rank.distance <= 15000)
            .sort((a, b) => a.distance! - b.distance!);
    }, [isAdmin, ranks, userLocation]);

    const mySubmissions = useMemo(() => {
        if (!currentUserId) return [];
        return ranks
            .map(rank => {
                const userDoc = rank.sourceDocs.find(doc => doc.ownerId === currentUserId && doc.isRankSubmission);
                return userDoc ? { ...rank, docIdToDelete: userDoc.docId } : null;
            })
            .filter((rank): rank is (Rank & { docIdToDelete: string }) => rank !== null);
    }, [ranks, currentUserId]);


    const handleDelete = async (docIdToDelete: string) => {
        if (!db) {
            toast({ title: "Feature Unavailable", description: "Deletion is disabled.", variant: "destructive" });
            return;
        }
        try {
            await deleteDoc(doc(db, "communityFares", docIdToDelete));
            toast({ title: "Success", description: "Your rank submission has been deleted." });
            if (selectedRank && selectedRank.sourceDocs.some(d => d.docId === docIdToDelete)) {
                setSelectedRank(null);
            }
            fetchRanks();
        } catch (error) {
            console.error("Error deleting rank:", error);
            toast({ title: "Error", description: "Could not delete your submission.", variant: "destructive" });
        }
    };
    
    const handleDeleteRank = async (rankToDelete: Rank) => {
        if (!isAdmin) {
            toast({ title: "Permission Denied", variant: "destructive" });
            return;
        }
        if (!db) {
            toast({ title: "Feature Unavailable", variant: "destructive" });
            return;
        }

        const docIds = rankToDelete.sourceDocs.map(doc => doc.docId);
        if (docIds.length === 0) return;

        try {
            const batch = writeBatch(db);
            docIds.forEach(id => {
                batch.delete(doc(db, "communityFares", id));
            });
            await batch.commit();

            toast({ title: "Rank Deleted", description: `"${rankToDelete.name}" and its ${docIds.length} source document(s) have been deleted.` });
            
            if (selectedRank?.id === rankToDelete.id) {
                setSelectedRank(null);
            }
            fetchRanks();
        } catch (error) {
            console.error("Error deleting rank:", error);
            toast({ title: "Error", description: "Could not delete the rank.", variant: "destructive" });
        }
    };

    const handleVote = async (rank: Rank, type: 'up' | 'down') => {
        if (!db) {
          toast({ title: "Feature Unavailable", description: "Voting is disabled because Firebase is not configured.", variant: "destructive" });
          return;
        }
        if (!rank.sourceDocs.length) {
          toast({ title: "Error", description: "Cannot vote on this rank as it has no source data.", variant: "destructive" });
          return;
        }
    
        const validDocs = rank.sourceDocs.filter(d => d.createdAt);
        if (validDocs.length === 0) {
            toast({ title: "Error", description: "Could not find a valid submission to vote on for this rank.", variant: "destructive" });
            return;
        }

        const targetDoc = validDocs.sort((a, b) => b.score - a.score || b.createdAt.toMillis() - a.createdAt.toMillis())[0];
        const docIdToUpdate = targetDoc.docId;
        const rankRef = doc(db, "communityFares", docIdToUpdate);
    
        try {
          const result = await runTransaction(db, async (transaction) => {
            const fareDoc = await transaction.get(rankRef);
            if (!fareDoc.exists()) {
              return 'not_found';
            }
    
            const data = fareDoc.data();
            const currentUpvotes = data.upvotes || 0;
            const currentDownvotes = data.downvotes || 0;
    
            if (type === 'down') {
              const newDownvotes = currentDownvotes + 1;
              if (newDownvotes >= 5 && !isAdmin) {
                transaction.delete(rankRef);
                return 'deleted';
              } else {
                const newScore = currentUpvotes - newDownvotes;
                transaction.update(rankRef, { downvotes: newDownvotes, score: newScore });
                return 'updated';
              }
            } else { // type === 'up'
              const newUpvotes = currentUpvotes + 1;
              const newScore = newUpvotes - currentDownvotes;
              transaction.update(rankRef, { upvotes: newUpvotes, score: newScore });
              return 'updated';
            }
          });
          
          if (result === 'deleted') {
            toast({ title: "Rank Removed", description: "This submission was removed due to multiple downvotes." });
          } else if (result === 'not_found') {
            toast({ title: "Rank Already Gone", description: "This submission was already deleted.", variant: "destructive" });
          }
          
          fetchRanks();
          if ((result === 'deleted' || result === 'not_found') && selectedRank?.id === rank.id) {
              setSelectedRank(null);
          }
    
        } catch (error) {
          console.error("Error voting with transaction:", error);
          toast({ title: "Error", description: "Could not register your vote. Please try again.", variant: "destructive" });
        }
      };

    async function onSubmit(values: z.infer<typeof formSchema>) {
        if (!currentUserId) {
            toast({ title: "Sign In Required", description: "You must be signed in to submit a rank.", variant: "destructive" });
            return;
        }
        
        if (!db) {
             toast({ title: "Database Not Available", description: "Cannot submit rank, Firebase not configured.", variant: "destructive" });
             return;
        }
        
        const hasManualCoords = typeof values.lat === 'number' && typeof values.lng === 'number';
        const hasPinnedLocation = !!pinnedLocation;

        if (!hasManualCoords && !hasPinnedLocation) {
            toast({
                title: "Location Required",
                description: "Please pin the rank's location on the map or enter coordinates.",
                variant: "destructive",
            });
            return;
        }

        const location = hasManualCoords 
            ? { lat: values.lat!, lng: values.lng! } 
            : pinnedLocation!;

        const DUPLICATE_RADIUS_METERS = 50;
        const trimmedName = values.name.trim();

        const isDuplicate = ranks.some(rank => 
            getDistance(rank.lat, rank.lng, location.lat, location.lng) < DUPLICATE_RADIUS_METERS && 
            rank.name.toLowerCase() === trimmedName.toLowerCase()
        );

        if (isDuplicate) {
            toast({
                title: "Duplicate Rank",
                description: "A rank with the same name already exists at this location.",
                variant: "destructive",
            });
            return;
        }

        setIsSubmitting(true);
        try {
            const rankData = {
                from: trimmedName,
                notes: trimmedName,
                to: 'N/A',
                fare: 0,
                lat: location.lat,
                lng: location.lng,
                ownerId: currentUserId,
                createdAt: serverTimestamp(),
                upvotes: 1,
                downvotes: 0,
                score: 1,
            };
            await addDoc(collection(db, "communityFares"), rankData);
            toast({ variant: "success", title: "Rank Submitted!", description: "Thanks for helping the community." });
            fetchRanks();
            form.reset({ name: '', lat: undefined, lng: undefined });
            setPinnedLocation(null);
            setIsSubmitDialogOpen(false);
        } catch (error) {
             const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
             toast({ title: "Submission Error", description: `Could not submit the rank. Details: ${errorMessage}`, variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    }
    
    const reCenterMap = () => {
        if (userLocation && map) {
            map.panTo(userLocation);
            map.setZoom(14);
        }
    };

    if (loadError || !isMapsEnabled) {
         return (
            <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Map Feature Disabled</AlertTitle>
                <AlertDescription>This feature is unavailable. Please configure your Google Maps API key.</AlertDescription>
            </Alert>
         );
    }
    
    if (!isMounted) {
        return <div className="flex justify-center items-center h-[65vh]"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    const userRankSubmission = selectedRank?.sourceDocs.find(doc => doc.ownerId === currentUserId && doc.isRankSubmission);

    const renderContent = () => {
        if (isLoading) {
            return <div className="flex justify-center items-center h-[65vh]"><Loader2 className="h-8 w-8 animate-spin" /></div>;
        }

        if (fetchError) {
            return (
                <Alert variant="destructive" className="my-4">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Data Error</AlertTitle>
                    <AlertDescription>{fetchError}</AlertDescription>
                </Alert>
            );
        }

        return (
            <>
                 <div className="flex justify-end mb-4">
                    <div className="flex items-center gap-1 rounded-md bg-muted p-1">
                        <Button
                            variant={viewMode === 'map' ? 'secondary' : 'ghost'}
                            size="sm"
                            onClick={() => setViewMode('map')}
                            className="h-8 px-3"
                        >
                            <MapIcon className="mr-2 h-4 w-4" />
                            Map
                        </Button>
                        <Button
                            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                            size="sm"
                            onClick={() => setViewMode('list')}
                            className="h-8 px-3"
                        >
                            <List className="mr-2 h-4 w-4" />
                            List
                        </Button>
                    </div>
                </div>

                {viewMode === 'map' ? (
                    <div className="relative h-[65vh] w-full rounded-lg overflow-hidden border">
                        <GoogleMap
                            mapContainerStyle={{ width: '100%', height: '100%' }}
                            center={center}
                            zoom={isAdmin ? 12 : 14}
                            onLoad={onMapLoad}
                            options={{ streetViewControl: false, mapTypeControl: false, fullscreenControl: false }}
                        >
                            {userLocation && <Marker position={userLocation} icon={{ url: '/assets/user_location_dot.svg', scaledSize: new window.google.maps.Size(30, 30) }} title="Your Location" />}
                            
                            {mapRanks.map((rank) => (
                                <Marker
                                    key={rank.id}
                                    position={{ lat: rank.lat, lng: rank.lng }}
                                    onClick={() => setSelectedRank(rank)}
                                    icon={{ url: '/assets/taxi_rank_pin.svg', scaledSize: new window.google.maps.Size(40, 40) }}
                                    title={rank.name}
                                />
                            ))}

                            {selectedRank && (
                                <InfoWindow position={{ lat: selectedRank.lat, lng: selectedRank.lng }} onCloseClick={() => setSelectedRank(null)}>
                                    <div className="p-2 max-w-xs space-y-2">
                                        <div className="flex justify-between items-start">
                                            <h4 className="font-bold text-md text-primary pr-2">{selectedRank.name}</h4>
                                            {userRankSubmission && (
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="w-6 h-6 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This will permanently delete your rank submission for "{selectedRank.name}".</AlertDialogDescription></AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction className={cn(buttonVariants({ variant: "destructive" }))} onClick={() => handleDelete(userRankSubmission.docId)}>Delete</AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            )}
                                        </div>
                                        
                                        {selectedRank.routes.length > 0 ? (
                                            <div className="mt-2">
                                                <p className="text-sm font-semibold text-muted-foreground">Known Routes:</p>
                                                <ul className="list-disc list-inside mt-1 text-sm max-h-24 overflow-y-auto">
                                                    {selectedRank.routes.map((route, i) => <li key={i}>{route.to} ({currencySymbol}{route.fare.toFixed(2)})</li>)}
                                                </ul>
                                            </div>
                                        ) : <p className="text-sm text-muted-foreground mt-2">No specific routes submitted from this rank yet.</p>}
                                        <Button asChild size="sm" variant="outline" className="w-full">
                                            <a href={`https://maps.google.com/?q=${selectedRank.lat},${selectedRank.lng}`} target="_blank" rel="noopener noreferrer">
                                                <ArrowUpRight className="mr-2 h-4 w-4" /> View in Maps
                                            </a>
                                        </Button>
                                        <div className="flex justify-end items-center gap-1 pt-2 border-t">
                                            <span className="text-xs text-muted-foreground mr-auto">Helpful?</span>
                                            <Button variant="ghost" size="icon" className='h-7 w-7' onClick={() => handleVote(selectedRank, 'up')} disabled={!db}>
                                                <ThumbsUp className="h-4 w-4 text-green-500" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className='h-7 w-7' onClick={() => handleVote(selectedRank, 'down')} disabled={!db}>
                                                <ThumbsDown className="h-4 w-4 text-red-500" />
                                            </Button>
                                        </div>
                                         {isAdmin && (
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="destructive" size="sm" className="w-full mt-2 text-xs h-8">
                                                        <Trash2 className="mr-2 h-4 w-4" /> Delete Rank (Admin)
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Admin: Delete Rank?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This will permanently delete "{selectedRank.name}" and all {selectedRank.sourceDocs.length} of its source documents. This cannot be undone.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction
                                                            className={buttonVariants({ variant: "destructive" })}
                                                            onClick={() => handleDeleteRank(selectedRank)}
                                                        >
                                                            Delete All
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        )}
                                    </div>
                                </InfoWindow>
                            )}
                        </GoogleMap>

                        {!isLoading && userLocation && mapRanks.length === 0 && (
                            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 bg-background/80 backdrop-blur-sm p-3 rounded-lg shadow-md text-center">
                                <p className="text-sm font-semibold">
                                    {isAdmin ? 'No ranks have been submitted yet.' : 'No ranks found within 15km.'}
                                </p>
                                <p className="text-xs text-muted-foreground">Try submitting one to help the community!</p>
                            </div>
                        )}
                        
                        <Button className="absolute bottom-4 left-4 z-10 shadow-lg" size="icon" onClick={reCenterMap} disabled={!userLocation}>
                            <LocateFixed className="h-5 w-5" />
                            <span className="sr-only">Center on my location</span>
                        </Button>

                        <Dialog open={isSubmitDialogOpen} onOpenChange={(isOpen) => {
                            setIsSubmitDialogOpen(isOpen);
                            if (!isOpen) {
                                form.reset({ name: '', lat: undefined, lng: undefined });
                                setPinnedLocation(null);
                            }
                        }}>
                            <DialogTrigger asChild>
                                <Button className="absolute bottom-4 right-4 z-10 shadow-lg" size="lg" disabled={!db || !currentUserId}>
                                    <MapPin className="mr-2 h-5 w-5" /> Submit New Rank
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Submit a New Taxi Rank</DialogTitle>
                                    <DialogDescription>
                                        {isAdmin 
                                            ? "Help others by adding a new rank. Provide a name and either pin its location on the map or enter coordinates manually."
                                            : "Help others by adding a new rank. You'll need to provide a name and pin its location on the map."
                                        }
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
                                                    <DialogTrigger asChild><Button type="button" variant="outline"><MapPin className="mr-2 h-4 w-4" />{pinnedLocation ? "Location Pinned!" : "Pin Location on Map"}</Button></DialogTrigger>
                                                    <DialogContent className="max-w-4xl h-[80vh] p-0 flex flex-col">
                                                        <div className="flex-grow min-h-0">
                                                            <GoogleDropOffMapPicker onLocationSelect={(loc) => { setPinnedLocation({ lat: loc.lat, lng: loc.lng }); setIsSubmitMapOpen(false); toast({ variant: "success", title: "Location Pinned!", description: loc.name }); }} />
                                                        </div>
                                                    </DialogContent>
                                                </Dialog>
                                                {pinnedLocation && <p className="text-sm text-muted-foreground">Location set via map!</p>}
                                            </div>

                                            {isAdmin && (
                                                <>
                                                    <div className='flex items-center gap-4'>
                                                        <Separator className="flex-1" />
                                                        <span className="text-xs text-muted-foreground">OR</span>
                                                        <Separator className="flex-1" />
                                                    </div>
                                                    <div className="space-y-2">
                                                        <Label className="text-sm font-medium">Admin: Enter Coordinates</Label>
                                                        <div className="grid grid-cols-2 gap-4">
                                                            <FormField control={form.control} name="lat" render={({ field }) => (
                                                                <FormItem>
                                                                    <FormLabel className="text-xs">Latitude</FormLabel>
                                                                    <FormControl><Input type="number" step="any" placeholder="-25.747" {...field} /></FormControl>
                                                                    <FormMessage />
                                                                </FormItem>
                                                            )} />
                                                            <FormField control={form.control} name="lng" render={({ field }) => (
                                                                <FormItem>
                                                                    <FormLabel className="text-xs">Longitude</FormLabel>
                                                                    <FormControl><Input type="number" step="any" placeholder="28.229" {...field} /></FormControl>
                                                                    <FormMessage />
                                                                </FormItem>
                                                            )} />
                                                        </div>
                                                    </div>
                                                </>
                                            )}
                                        </fieldset>
                                        <DialogFooter>
                                            <Button type="submit" disabled={isSubmitting || !db}>
                                                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />} Submit Rank
                                            </Button>
                                        </DialogFooter>
                                    </form>
                                </Form>
                            </DialogContent>
                        </Dialog>
                    </div>
                ) : (
                    <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-3">
                        {listRanks.length > 0 ? (
                            listRanks.map(rank => (
                                <Card key={rank.id}>
                                    <CardContent className="p-4 flex items-center justify-between">
                                        <div>
                                            <h4 className="font-bold">{rank.name}</h4>
                                            {rank.distance !== null && (
                                                <p className="text-sm text-muted-foreground">
                                                    Approx. {(rank.distance / 1000).toFixed(1)} km away
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button size="sm" onClick={() => {
                                                setViewMode('map');
                                                setSelectedRank(rank);
                                                if(map) {
                                                    const newCenter = { lat: rank.lat, lng: rank.lng };
                                                    map.panTo(newCenter);
                                                    map.setZoom(16);
                                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                                }
                                            }}>
                                                <MapIcon className="mr-2 h-4 w-4" /> View on Map
                                            </Button>
                                            <Button variant="ghost" size="icon" className='h-8 w-8' onClick={() => handleVote(rank, 'up')} disabled={!db}>
                                                <ThumbsUp className="h-4 w-4 text-green-500" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className='h-8 w-8' onClick={() => handleVote(rank, 'down')} disabled={!db}>
                                                <ThumbsDown className="h-4 w-4 text-red-500" />
                                            </Button>
                                            {isAdmin && (
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="destructive" size="icon" className="h-8 w-8">
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Admin: Delete Rank?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                This will permanently delete "{rank.name}" and all of its source documents. This cannot be undone.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction
                                                                className={buttonVariants({ variant: "destructive" })}
                                                                onClick={() => handleDeleteRank(rank)}
                                                            >
                                                                Delete
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            ))
                        ) : (
                            <div className="text-center text-muted-foreground py-10">
                                <p>{isAdmin ? 'No ranks found.' : 'No nearby ranks found within 15km.'}</p>
                            </div>
                        )}
                    </div>
                )}
            </>
        )
    }

    return (
        <div className="flex flex-col h-full w-full space-y-4">
             <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Route /> Find a Route</CardTitle>
                    <CardDescription>Enter your destination to find the nearest rank and fare.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex gap-2">
                        <Input
                            placeholder="e.g., Sandton"
                            value={destination}
                            onChange={(e) => setDestination(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleFindRoute()}
                            disabled={isSearching || !userLocation}
                        />
                        <Button onClick={handleFindRoute} disabled={isSearching || !destination.trim() || !userLocation}>
                            {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                            <span className="hidden sm:inline ml-2">Find</span>
                        </Button>
                    </div>
                    {!userLocation && <p className="text-xs text-destructive mt-2">Please enable location services to find a route.</p>}
                </CardContent>
            </Card>

            {searchResult && (
                <Card className="bg-primary/10 border-primary/50">
                    <CardHeader>
                        <CardTitle className="text-lg">Route Suggestion</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {searchResult === 'not_found' ? (
                            <p className="text-muted-foreground">No ranks found with a route to "{destination}". Try checking the spelling or submitting a new fare in the Community Fares section.</p>
                        ) : (
                            <div className="space-y-3">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Go to:</span>
                                    <span className="font-bold">{searchResult.rank.name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Destination:</span>
                                    <span className="font-bold">{searchResult.route.to}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Est. Fare:</span>
                                    <span className="font-bold">{currencySymbol}{searchResult.route.fare.toFixed(2)}</span>
                                </div>
                                <Button className="w-full mt-2" onClick={() => {
                                    setViewMode('map');
                                    setSelectedRank(searchResult.rank);
                                    if(map) {
                                        const newCenter = { lat: searchResult.rank.lat, lng: searchResult.rank.lng };
                                        map.panTo(newCenter);
                                        map.setZoom(16);
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }
                                }}>
                                    <MapIcon className="mr-2 h-4 w-4" /> Show on Map
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}

            <Separator />
            
            {renderContent()}
            
            <div className="mt-6 flex-shrink-0">
                <Card>
                    <CardHeader>
                        <CardTitle>My Rank Submissions</CardTitle>
                        <CardDescription>A list of the ranks you've submitted. You can manage them here.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {mySubmissions.length > 0 ? (
                             <div className="space-y-3 max-h-48 overflow-y-auto pr-3">
                                {mySubmissions.map(rank => (
                                    <div key={rank.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                                        <div>
                                            <p className="font-semibold">{rank.name}</p>
                                        </div>
                                        <div className="flex gap-2">
                                            <Button variant="outline" size="sm" onClick={() => {
                                                if(map) {
                                                    const newCenter = { lat: rank.lat, lng: rank.lng };
                                                    map.panTo(newCenter);
                                                    map.setZoom(16);
                                                    setSelectedRank(rank);
                                                    setViewMode('map');
                                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                                }
                                            }}>
                                                <Eye className="mr-2 h-4 w-4" />
                                                View
                                            </Button>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="destructive" size="sm" disabled={!currentUserId}>
                                                        <Trash2 className="mr-2 h-4 w-4" /> Delete
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>This will permanently delete your rank submission for "{rank.name}". This action cannot be undone.</AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction className={buttonVariants({ variant: "destructive" })} onClick={() => handleDelete(rank.docIdToDelete)}>
                                                            Delete
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-muted-foreground text-center py-4">You have not submitted any ranks yet.</p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default RankFinder;
