
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { GoogleMap, Marker, InfoWindow } from '@react-google-maps/api';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp, deleteDoc, doc, limit, writeBatch, runTransaction } from "firebase/firestore";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, MapPin, Send, AlertTriangle, ArrowUpRight, LocateFixed, Map as MapIcon, List, Search, Route, ThumbsUp, ThumbsDown, Trash2, CheckCircle, Star, Camera, Check } from 'lucide-react';
import { useSettings } from '@/context/SettingsContext';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import dynamic from 'next/dynamic';
import { getDistance, cn } from '@/lib/utils';
import { useGoogleMapsApi } from '@/context/GoogleMapsApiContext';
import { Separator } from './ui/separator';
import Link from 'next/link';
import type { Quest } from './Quests';

const GoogleDropOffMapPicker = dynamic(() => import('@/components/GoogleDropOffMapPicker'), {
    ssr: false,
    loading: () => <div className="h-full w-full flex items-center justify-center bg-muted rounded-md"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /> <p className="ml-2">Loading Map...</p></div>
});

const MY_RANKS_KEY = 'my_submitted_ranks';
const DISCOVERED_RANKS_KEY = 'discovered_taxi_ranks';
const QUEST_STATUS_KEY = 'quest_status';
const DISCOVERY_RADIUS_METERS = 50;

// Re-defining sample quests here to avoid circular dependency. In a real app, this would come from a shared source/API.
const allQuests: Quest[] = [
    { id: 'quest1', from: 'Rosebank', to: 'Sandton', xp: 100, description: 'Travel the popular commuter route from Rosebank to Sandton.' },
    { id: 'quest2', from: 'Bree Street Rank', to: 'Fourways Mall', xp: 150, description: 'Take a trip from the bustling Bree Street Rank to the Fourways shopping district.' },
    { id: 'quest3', from: 'Centurion', to: 'Pretoria CBD', xp: 120, description: 'Journey from the suburban hub of Centurion to the heart of the capital.' },
    { id: 'quest4', from: 'Mamelodi', to: 'Menlyn', xp: 80, description: 'A classic trip from Mamelodi to the Menlyn shopping centre.' },
];

interface Rank {
  id: string; // Composite key of lat,lng
  name: string;
  lat: number;
  lng: number;
  routes: { to: string; fare: number }[];
  sourceDocs: {
    docId: string;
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
});

const userAvatarSvg = `
  <svg width="50" height="50" viewBox="0 0 50 50" fill="none" xmlns="http://www.w3.org/2000/svg">
    <g filter="url(#filter0_d_1_1)">
      <circle cx="25" cy="21" r="18" fill="rgba(45, 156, 219, 0.2)"/>
      <g>
        <path d="M25 32C28.3137 32 31 29.3137 31 26C31 22.6863 28.3137 20 25 20C21.6863 20 19 22.6863 19 26C19 29.3137 21.6863 32 25 32Z" fill="#2D9CDB"/>
        <path d="M25 21C26.6569 21 28 19.6569 28 18C28 16.3431 26.6569 15 25 15C23.3431 15 22 16.3431 22 18C22 19.6569 23.3431 21 25 21Z" fill="#2D9CDB"/>
      </g>
    </g>
    <defs>
      <filter id="filter0_d_1_1" x="0" y="0" width="50" height="50" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
        <feFlood flood-opacity="0" result="BackgroundImageFix"/>
        <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"/>
        <feOffset dy="4"/>
        <feGaussianBlur stdDeviation="3.5"/>
        <feComposite in2="hardAlpha" operator="out"/>
        <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.25 0"/>
        <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_1_1"/>
        <feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_1_1" result="shape"/>
      </filter>
    </defs>
  </svg>
`;

const userAvatarDataUri = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(userAvatarSvg)}`;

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
    
    const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [myRankIds, setMyRankIds] = useState<string[]>([]);
    const [discoveredRanks, setDiscoveredRanks] = useState<Set<string>>(new Set());
    const [completedQuests, setCompletedQuests] = useState<Set<string>>(new Set());


    const { toast } = useToast();
    const { currencySymbol } = useSettings();
    const isMapsEnabled = !!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: { name: '' },
    });

    useEffect(() => {
        try {
            const storedRankIds = localStorage.getItem(MY_RANKS_KEY);
            if (storedRankIds) setMyRankIds(JSON.parse(storedRankIds));

            const storedDiscoveredIds = localStorage.getItem(DISCOVERED_RANKS_KEY);
            if(storedDiscoveredIds) setDiscoveredRanks(new Set(JSON.parse(storedDiscoveredIds)));

            const storedQuestStatus = localStorage.getItem(QUEST_STATUS_KEY);
            if(storedQuestStatus) setCompletedQuests(new Set(JSON.parse(storedQuestStatus)));

        } catch (error) {
            console.error("Failed to load IDs from local storage", error);
        }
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
                if (!fare.lat || !fare.lng || !fare.notes) continue;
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
    
    const handleDiscoverRank = (rank: Rank) => {
        const newDiscovered = new Set(discoveredRanks);
        newDiscovered.add(rank.id);
        setDiscoveredRanks(newDiscovered);
        localStorage.setItem(DISCOVERED_RANKS_KEY, JSON.stringify(Array.from(newDiscovered)));
        toast({
            variant: "success",
            title: "Rank Discovered!",
            description: `You've discovered ${rank.name}. Keep exploring!`,
        });
        if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
    };

    const handleCompleteQuest = (quest: Quest) => {
        const newCompleted = new Set(completedQuests);
        newCompleted.add(quest.id);
        setCompletedQuests(newCompleted);
        localStorage.setItem(QUEST_STATUS_KEY, JSON.stringify(Array.from(newCompleted)));
        toast({
            variant: "success",
            title: "Quest Completed!",
            description: `You earned ${quest.xp} XP for traveling to ${quest.to}!`,
        });
         if (navigator.vibrate) navigator.vibrate([100, 50, 100, 50, 100]);
    };

    const handleFindRoute = () => {
        if (!destination.trim() || !userLocation) {
            toast({ title: "Information Missing", description: "Please enter a destination and ensure location services are enabled.", variant: "destructive" });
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
        
        setTimeout(() => {
            setSearchResult(bestMatch ? bestMatch : 'not_found');
            setIsSearching(false);
        }, 500);
    };

    const listRanks = useMemo(() => {
        const ranksWithDistance = ranks.map(rank => ({
            ...rank,
            distance: userLocation ? getDistance(userLocation.lat, userLocation.lng, rank.lat, rank.lng) : null,
        }));

        return ranksWithDistance
            .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
    }, [ranks, userLocation]);

    const handleDeleteRank = async (rank: Rank) => {
        if (!db) return;
        const rankSubmissionDoc = rank.sourceDocs.find(d => d.isRankSubmission);
        if (!rankSubmissionDoc) {
            toast({ title: "Cannot Delete", description: "This rank is consolidated from fare data and cannot be deleted directly.", variant: "destructive" });
            return;
        }

        const isOwner = myRankIds.includes(rankSubmissionDoc.docId);
        const canDelete = rankSubmissionDoc.createdAt?.toDate && (Date.now() - rankSubmissionDoc.createdAt.toDate().getTime()) < 5 * 60 * 1000;
        
        if (!isOwner || !canDelete) {
             toast({ title: "Cannot Delete", description: "You can only delete ranks you submitted within 5 minutes.", variant: "destructive" });
            return;
        }
        
        try {
            await deleteDoc(doc(db, "communityFares", rankSubmissionDoc.docId));
            const newIds = myRankIds.filter(id => id !== rankSubmissionDoc.docId);
            setMyRankIds(newIds);
            localStorage.setItem(MY_RANKS_KEY, JSON.stringify(newIds));
            toast({ variant: "success", title: "Rank Deleted", description: `"${rank.name}" has been removed.` });
            fetchRanks(); // Refetch to update the UI
            setSelectedRank(null);
        } catch (error) {
            console.error("Error deleting rank:", error);
            toast({ variant: "destructive", title: "Deletion Failed", description: "Could not delete the rank." });
        }
    };

    async function onSubmit(values: z.infer<typeof formSchema>) {
        if (!db) {
             toast({ title: "Database Not Available", description: "Cannot submit rank.", variant: "destructive" });
             return;
        }
        if (!pinnedLocation) {
            toast({ title: "Location Required", description: "Please pin the rank's location on the map.", variant: "destructive" });
            return;
        }
        const DUPLICATE_RADIUS_METERS = 50;
        const trimmedName = values.name.trim();
        const isDuplicate = ranks.some(rank => 
            getDistance(rank.lat, rank.lng, pinnedLocation.lat, pinnedLocation.lng) < DUPLICATE_RADIUS_METERS && 
            rank.name.toLowerCase() === trimmedName.toLowerCase()
        );
        if (isDuplicate) {
            toast({ title: "Duplicate Rank", description: "A rank with the same name already exists at this location.", variant: "destructive" });
            return;
        }
        setIsSubmitting(true);
        try {
            const docRef = await addDoc(collection(db, "communityFares"), {
                from: trimmedName,
                notes: trimmedName,
                to: 'N/A', fare: 0,
                lat: pinnedLocation.lat, lng: pinnedLocation.lng,
                createdAt: serverTimestamp(),
                upvotes: 1, downvotes: 0, score: 1,
            });

            const newIds = [...myRankIds, docRef.id];
            setMyRankIds(newIds);
            localStorage.setItem(MY_RANKS_KEY, JSON.stringify(newIds));

            toast({ variant: "success", title: "Rank Submitted!", description: "Thanks for helping the community." });
            fetchRanks();
            form.reset({ name: '' });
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

        const getRankStatus = (rank: Rank): { status: 'discovered' | 'inRange' | 'undiscovered', distance: number | null, questToComplete?: Quest } => {
            if (discoveredRanks.has(rank.id)) {
                const quest = allQuests.find(q => !completedQuests.has(q.id) && q.to.toLowerCase() === rank.name.toLowerCase());
                return { status: 'discovered', distance: null, questToComplete: quest };
            }
            if (userLocation) {
                const distance = getDistance(userLocation.lat, userLocation.lng, rank.lat, rank.lng);
                if (distance <= DISCOVERY_RADIUS_METERS) return { status: 'inRange', distance };
                return { status: 'undiscovered', distance };
            }
            return { status: 'undiscovered', distance: null };
        };

        return (
            <>
                 <div className="flex justify-between items-center mb-4">
                    <p className="text-sm text-muted-foreground">Discovered Ranks: {discoveredRanks.size} / {ranks.length}</p>
                    <div className="flex items-center gap-1 rounded-md bg-muted p-1">
                        <Button variant={viewMode === 'map' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('map')} className="h-8 px-3"><MapIcon className="mr-2 h-4 w-4" />Map</Button>
                        <Button variant={viewMode === 'list' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('list')} className="h-8 px-3"><List className="mr-2 h-4 w-4" />List</Button>
                    </div>
                </div>

                {viewMode === 'map' ? (
                    <div className="relative h-[65vh] w-full rounded-lg overflow-hidden border">
                        <GoogleMap
                            mapContainerStyle={{ width: '100%', height: '100%' }}
                            center={center}
                            zoom={14}
                            onLoad={onMapLoad}
                            options={{ streetViewControl: false, mapTypeControl: false, fullscreenControl: false }}
                        >
                            {userLocation && <Marker position={userLocation} icon={{ url: userAvatarDataUri, anchor: new window.google.maps.Point(25, 25) }} title="Your Location" />}
                            {ranks.map((rank) => {
                                const { status } = getRankStatus(rank);
                                const isDiscovered = status === 'discovered';
                                const isInRange = status === 'inRange';
                                return (
                                    <Marker 
                                        key={rank.id} 
                                        position={{ lat: rank.lat, lng: rank.lng }} 
                                        onClick={() => setSelectedRank(rank)} 
                                        icon={{ url: '/assets/taxi_rank_pin.svg', scaledSize: new window.google.maps.Size(40, 40) }}
                                        opacity={isDiscovered || isInRange ? 1.0 : 0.4}
                                        animation={isInRange ? window.google.maps.Animation.BOUNCE : undefined}
                                        title={rank.name}
                                    />
                                );
                            })}
                            {selectedRank && (
                                <InfoWindow position={{ lat: selectedRank.lat, lng: selectedRank.lng }} onCloseClick={() => setSelectedRank(null)}>
                                    <div className="p-2 max-w-xs space-y-2">
                                        <div className="flex justify-between items-start">
                                            <h4 className="font-bold text-md text-primary pr-2">{selectedRank.name}</h4>
                                             {getRankStatus(selectedRank).status === 'discovered' && <CheckCircle className="h-5 w-5 text-green-500" />}
                                        </div>

                                        {(() => {
                                            const { status, questToComplete } = getRankStatus(selectedRank);
                                            if (status === 'inRange') {
                                                return <Button className="w-full bg-green-600 hover:bg-green-700" onClick={() => handleDiscoverRank(selectedRank)}><Star className="mr-2 h-4 w-4"/>Discover Rank</Button>
                                            }
                                            if (status === 'discovered') {
                                                if (questToComplete) {
                                                     return <Button className="w-full bg-yellow-500 hover:bg-yellow-600 text-black" onClick={() => handleCompleteQuest(questToComplete)}><Check className="mr-2 h-4 w-4"/>Complete Quest (+{questToComplete.xp} XP)</Button>
                                                }
                                                if(selectedRank.routes.length > 0) {
                                                    return <div className="mt-2"><p className="text-sm font-semibold text-muted-foreground">Known Routes:</p><ul className="list-disc list-inside mt-1 text-sm max-h-24 overflow-y-auto">{selectedRank.routes.map((route, i) => <li key={i}>{route.to} ({currencySymbol}{route.fare.toFixed(2)})</li>)}</ul></div>
                                                } else {
                                                    return <p className="text-sm text-muted-foreground mt-2">No specific routes submitted yet.</p>
                                                }
                                            }
                                            return <p className="text-sm text-muted-foreground">Get closer to discover this rank!</p>
                                        })()}

                                        <div className="flex gap-2 w-full">
                                            <Button asChild size="sm" variant="outline" className="flex-1"><a href={`https://maps.google.com/?q=${selectedRank.lat},${selectedRank.lng}`} target="_blank" rel="noopener noreferrer"><ArrowUpRight className="mr-2 h-4 w-4" />View</a></Button>
                                            {getRankStatus(selectedRank).status === 'discovered' && (
                                                <Button asChild size="sm" variant="outline" className="flex-1"><Link href={`/ar-view?name=${encodeURIComponent(selectedRank.name)}`}><Camera className="mr-2 h-4 w-4" />AR View</Link></Button>
                                            )}
                                        </div>
                                        
                                        {getRankStatus(selectedRank).status === 'discovered' && (
                                            <div className="flex justify-end items-center gap-1 pt-2 border-t">
                                                <span className="text-xs text-muted-foreground mr-auto">Helpful?</span>
                                                {(() => {
                                                    const rankSubmissionDoc = selectedRank.sourceDocs.find(d => d.isRankSubmission);
                                                    if (rankSubmissionDoc) {
                                                        const isOwner = myRankIds.includes(rankSubmissionDoc.docId);
                                                        const canDelete = isOwner && rankSubmissionDoc.createdAt?.toDate && (Date.now() - rankSubmissionDoc.createdAt.toDate().getTime()) < 5 * 60 * 1000;
                                                        if (canDelete) {
                                                          return (
                                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDeleteRank(selectedRank)}>
                                                              <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                          );
                                                        }
                                                    }
                                                    return null;
                                                })()}
                                                <Button variant="ghost" size="icon" className='h-7 w-7'><ThumbsUp className="h-4 w-4 text-green-500" /></Button>
                                                <Button variant="ghost" size="icon" className='h-7 w-7'><ThumbsDown className="h-4 w-4 text-red-500" /></Button>
                                            </div>
                                        )}
                                    </div>
                                </InfoWindow>
                            )}
                        </GoogleMap>

                        <Button className="absolute bottom-4 left-4 z-10 shadow-lg" size="icon" onClick={reCenterMap} disabled={!userLocation}><LocateFixed className="h-5 w-5" /><span className="sr-only">Center on me</span></Button>

                        <Dialog open={isSubmitDialogOpen} onOpenChange={(isOpen) => { setIsSubmitDialogOpen(isOpen); if (!isOpen) { form.reset({ name: '' }); setPinnedLocation(null); } }}>
                            <DialogTrigger asChild><Button className="absolute bottom-4 right-4 z-10 shadow-lg" size="lg"><MapPin className="mr-2 h-5 w-5" /> Submit New Rank</Button></DialogTrigger>
                            <DialogContent>
                                <DialogHeader><DialogTitle>Submit a New Taxi Rank</DialogTitle><DialogDescription>Help others by adding a new rank. Provide a name and pin its location on the map.</DialogDescription></DialogHeader>
                                <Form {...form}>
                                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                                        <fieldset disabled={isSubmitting} className="space-y-4">
                                            <FormField control={form.control} name="name" render={({ field }) => (<FormItem><FormLabel>Rank Name</FormLabel><FormControl><Input placeholder="e.g., Bree Street Rank" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                            <div className="flex items-center space-x-4">
                                                <Dialog open={isSubmitMapOpen} onOpenChange={setIsSubmitMapOpen}>
                                                    <DialogTrigger asChild><Button type="button" variant="outline"><MapPin className="mr-2 h-4 w-4" />{pinnedLocation ? "Location Pinned!" : "Pin Location on Map"}</Button></DialogTrigger>
                                                    <DialogContent className="max-w-4xl h-[80vh] p-0 flex flex-col">
                                                        <div className="flex-grow min-h-0"><GoogleDropOffMapPicker onLocationSelect={(loc) => { setPinnedLocation({ lat: loc.lat, lng: loc.lng }); setIsSubmitMapOpen(false); toast({ variant: "success", title: "Location Pinned!", description: loc.name }); }} /></div>
                                                    </DialogContent>
                                                </Dialog>
                                                {pinnedLocation && <p className="text-sm text-muted-foreground">Location set!</p>}
                                            </div>
                                        </fieldset>
                                        <DialogFooter><Button type="submit" disabled={isSubmitting}>{isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />} Submit Rank</Button></DialogFooter>
                                    </form>
                                </Form>
                            </DialogContent>
                        </Dialog>
                    </div>
                ) : (
                    <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-3">
                        {listRanks.map(rank => {
                            const { status, distance, questToComplete } = getRankStatus(rank);
                            const isDiscovered = status === 'discovered';
                            const isInRange = status === 'inRange';
                            return (
                                <Card key={rank.id} className={cn(!isDiscovered && !isInRange && "bg-muted text-muted-foreground", isInRange && "border-primary")}>
                                    <CardContent className="p-4 flex items-center justify-between">
                                        <div>
                                            <h4 className={cn("font-bold", isDiscovered && "text-primary")}>{rank.name}</h4>
                                            {distance !== null && !isDiscovered && (
                                                <p className="text-sm">{isInRange ? "In range!" : `Approx. ${(distance / 1000).toFixed(1)} km away`}</p>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {isInRange && <Button size="sm" onClick={() => handleDiscoverRank(rank)}><Star className="mr-2 h-4 w-4"/>Discover</Button>}
                                            {isDiscovered && questToComplete && <Button size="sm" className="bg-yellow-500 hover:bg-yellow-600 text-black" onClick={() => handleCompleteQuest(questToComplete)}><Check className="mr-2 h-4 w-4"/>Complete</Button>}
                                            {isDiscovered && !questToComplete && <Button size="sm" onClick={() => { setViewMode('map'); setSelectedRank(rank); if(map) { map.panTo({ lat: rank.lat, lng: rank.lng }); map.setZoom(16); window.scrollTo({ top: 0, behavior: 'smooth' }); } }}><MapIcon className="mr-2 h-4 w-4" /> View</Button>}
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </>
        )
    }

    return (
        <div className="flex flex-col h-full w-full space-y-4">
             <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><Route /> Find a Route</CardTitle><CardDescription>Enter your destination to find the nearest *discovered* rank and fare.</CardDescription></CardHeader>
                <CardContent>
                    <fieldset disabled={isSearching || !userLocation} className="flex gap-2">
                        <Input placeholder="e.g., Sandton" value={destination} onChange={(e) => setDestination(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleFindRoute()} />
                        <Button onClick={handleFindRoute} disabled={!destination.trim()}>{isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}<span className="hidden sm:inline ml-2">Find</span></Button>
                    </fieldset>
                    {!userLocation && <p className="text-xs text-destructive mt-2">Please enable location services to find a route.</p>}
                </CardContent>
            </Card>

            {searchResult && (
                <Card className="bg-primary/10 border-primary/50">
                    <CardHeader><CardTitle className="text-lg">Route Suggestion</CardTitle></CardHeader>
                    <CardContent>
                        {searchResult === 'not_found' ? (
                            <p className="text-muted-foreground">No discovered ranks found with a route to "{destination}". Discover more ranks to improve search.</p>
                        ) : (
                            <div className="space-y-3">
                                <div className="flex justify-between"><span className="text-muted-foreground">Go to:</span><span className="font-bold">{searchResult.rank.name}</span></div>
                                <div className="flex justify-between"><span className="text-muted-foreground">Destination:</span><span className="font-bold">{searchResult.route.to}</span></div>
                                <div className="flex justify-between"><span className="text-muted-foreground">Est. Fare:</span><span className="font-bold">{currencySymbol}{searchResult.route.fare.toFixed(2)}</span></div>
                                <Button className="w-full mt-2" onClick={() => { setViewMode('map'); setSelectedRank(searchResult.rank); if(map) { map.panTo({ lat: searchResult.rank.lat, lng: searchResult.rank.lng }); map.setZoom(16); window.scrollTo({ top: 0, behavior: 'smooth' }); } }}><MapIcon className="mr-2 h-4 w-4" /> Show on Map</Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}

            <Separator />
            
            {renderContent()}
        </div>
    );
};

export default RankFinder;
