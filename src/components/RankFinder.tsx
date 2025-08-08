
'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { GoogleMap, Marker, InfoWindow } from '@react-google-maps/api';
import { db } from '@/lib/firebase';
import { collection, query, getDocs, addDoc, serverTimestamp, deleteDoc, doc, runTransaction } from "firebase/firestore";
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, MapPin, Send, AlertTriangle, ArrowRight, LocateFixed, Map as MapIcon, List, Search, Route, ThumbsUp, ThumbsDown, Trash2, Check, PlusCircle, MinusCircle, Wand2 } from 'lucide-react';
import { useSettings } from '@/context/SettingsContext';
import { Alert, AlertDescription, AlertTitle as UIAlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import dynamic from 'next/dynamic';
import { getDistance, cn } from '@/lib/utils';
import { useGoogleMapsApi } from '@/context/GoogleMapsApiContext';
import { Separator } from './ui/separator';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription } from "@/components/ui/alert-dialog";
import { validateFareSubmission, type ValidateFareOutput } from '@/ai/flows/validate-fare-submission-flow';
import { consolidateRanks } from '@/ai/flows/consolidate-ranks-flow';
import Link from 'next/link';

const GoogleDropOffMapPicker = dynamic(() => import('@/components/GoogleDropOffMapPicker'), {
    ssr: false,
    loading: () => <div className="h-full w-full flex items-center justify-center bg-muted rounded-md"><Loader2 className="h-8 w-8 animate-spin" /> <p className="ml-2">Loading Map...</p></div>
});

const MY_FARES_KEY = 'my_community_fares';
const MIN_SUBMISSIONS_FOR_VERIFIED = 5;
const MIN_SCORE_FOR_VERIFIED = 10;

interface Fare {
  id: string;
  from: string;
  to: string;
  fare: number;
  notes?: string;
  upvotes: number;
  downvotes: number;
  score: number;
  createdAt: any;
  lat?: number;
  lng?: number;
  distance?: number;
}

interface Rank {
  id: string; // Composite key of lat,lng
  name: string;
  lat: number;
  lng: number;
  routes: { to: string; fare: number }[];
  isVerified: boolean;
  sourceDocs: {
    docId: string;
    isRankSubmission: boolean;
    score: number;
    createdAt: any;
  }[];
}

const formSchema = z.object({
  from: z.string().min(2, 'Please enter an origin.'),
  notes: z.string().min(2, 'Please enter a rank name.'),
  routes: z.array(z.object({
    to: z.string().min(2, 'Please enter a destination.'),
    fare: z.coerce.number().positive('Fare must be a positive number.'),
  })).min(1, 'Please add at least one destination.'),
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
    const [fares, setFares] = useState<Fare[]>([]);
    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [selectedRank, setSelectedRank] = useState<Rank | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [center, setCenter] = useState({ lat: -25.747868, lng: 28.229271 }); // Default to Pretoria
    const [map, setMap] = useState<google.maps.Map | null>(null);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [pinnedLocation, setPinnedLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [isSubmitMapOpen, setIsSubmitMapOpen] = useState(false);
    
    const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [myFareIds, setMyFareIds] = useState<string[]>([]);

    const [listSearchTerm, setListSearchTerm] = useState('');
    const [validationResult, setValidationResult] = useState<ValidateFareOutput | null>(null);
    const [isValidationDialogOpen, setIsValidationDialogOpen] = useState(false);
    const [potentialDuplicate, setPotentialDuplicate] = useState<Fare | null>(null);
    const [isDuplicateDialogOpen, setIsDuplicateDialogOpen] = useState(false);
    const [showSuggestions, setShowSuggestions] = useState(false);

    const { toast } = useToast();
    const { currencySymbol } = useSettings();
    const isMapsEnabled = !!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: { from: '', notes: '', routes: [{ to: '', fare: undefined }] },
    });
     const { fields, append, remove } = useFieldArray({ control: form.control, name: "routes" });

    useEffect(() => {
        try {
            const storedFareIds = localStorage.getItem(MY_FARES_KEY);
            if (storedFareIds) setMyFareIds(JSON.parse(storedFareIds));
        } catch (error) {
            console.error("Failed to load IDs from local storage", error);
        }
        const timeoutId = setTimeout(() => setIsMounted(true), 100);
        return () => clearTimeout(timeoutId);
    }, []);

    const fetchData = useCallback(async () => {
        if (!db) {
            setFetchError("This feature is unavailable. Please configure Firebase.");
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        try {
            const faresSnapshot = await getDocs(query(collection(db, "communityFares")));
            const rawDocs: any[] = [];
            const faresData: Fare[] = [];
            
            faresSnapshot.forEach((doc) => {
                const data = doc.data();
                rawDocs.push({ id: doc.id, ...data });
                // Only populate fares list with actual routes
                if (data.to && data.to !== 'N/A' && data.fare > 0) {
                     faresData.push({ id: doc.id, ...data } as Fare);
                }
            });
            setFares(faresData);

            const locationGroups = new Map<string, any[]>();
            for (const doc of rawDocs) {
                if (!doc.lat || !doc.lng || !doc.from) continue;
                const rankIdentifier = `${doc.lat.toFixed(4)},${doc.lng.toFixed(4)}`;
                if (!locationGroups.has(rankIdentifier)) {
                    locationGroups.set(rankIdentifier, []);
                }
                locationGroups.get(rankIdentifier)!.push(doc);
            }
            
            const rankMap = new Map<string, Rank>();

            await Promise.all(
                Array.from(locationGroups.entries()).map(async ([rankIdentifier, docs]) => {
                    const rankNames = docs.map(d => d.notes || d.from).filter(Boolean);
                    if (rankNames.length === 0) return;

                    let canonicalName;
                    try {
                        const consolidationResult = await consolidateRanks({ rankNames });
                        canonicalName = consolidationResult.canonicalName;
                    } catch (e) {
                        console.error("AI Consolidation failed, using fallback for rank:", rankIdentifier, e);
                        canonicalName = rankNames.sort((a, b) => rankNames.filter(v => v === a).length - rankNames.filter(v => v === b).length).pop()!;
                    }

                    const representativeDoc = docs[0];
                    const totalScore = docs.reduce((acc, doc) => acc + (doc.score || 0), 0);
                    const isVerified = docs.length >= MIN_SUBMISSIONS_FOR_VERIFIED && totalScore >= MIN_SCORE_FOR_VERIFIED;
                    
                    const consolidatedRank: Rank = {
                        id: rankIdentifier,
                        name: canonicalName,
                        lat: representativeDoc.lat,
                        lng: representativeDoc.lng,
                        routes: [],
                        isVerified: isVerified,
                        sourceDocs: docs.map(d => ({ docId: d.id, isRankSubmission: d.to === 'N/A', score: d.score || 0, createdAt: d.createdAt }))
                    };

                    for (const doc of docs) {
                        if (doc.to && doc.fare > 0 && doc.to !== 'N/A') {
                            if (!consolidatedRank.routes.some(r => r.to.toLowerCase() === doc.to.toLowerCase())) {
                                consolidatedRank.routes.push({ to: doc.to, fare: doc.fare });
                            }
                        }
                    }
                    rankMap.set(rankIdentifier, consolidatedRank);
                })
            );

            setRanks(Array.from(rankMap.values()));
            setFetchError(null);
        } catch (error) {
            console.error("Error fetching data:", error);
            setFetchError("Could not load data. The database may be configured to require sign-in to view this content.");
        } finally {
            setIsLoading(false);
        }
    }, []);
    
    useEffect(() => {
        fetchData();
    }, [fetchData]);
    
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

    const handleVote = async (id: string, type: 'up' | 'down') => {
        if (!db) return;
        const fareRef = doc(db, "communityFares", id);
        try {
            await runTransaction(db, async (transaction) => {
                const fareDoc = await transaction.get(fareRef);
                if (!fareDoc.exists()) throw new Error("Document does not exist!");
                const data = fareDoc.data();
                const upvotes = type === 'up' ? (data.upvotes || 0) + 1 : data.upvotes || 0;
                const downvotes = type === 'down' ? (data.downvotes || 0) + 1 : data.downvotes || 0;
                transaction.update(fareRef, { upvotes, downvotes, score: upvotes - downvotes });
            });
            fetchData();
        } catch (error) {
            toast({ title: "Error", description: "Could not register your vote.", variant: "destructive" });
        }
    };
    
    const handleDeleteFare = async (id: string) => {
        if (!db) return;
        try {
            await deleteDoc(doc(db, "communityFares", id));
            const newIds = myFareIds.filter(fid => fid !== id);
            setMyFareIds(newIds);
            localStorage.setItem(MY_FARES_KEY, JSON.stringify(newIds));
            toast({ variant: "success", title: "Success", description: "Your submission has been deleted." });
            fetchData();
        } catch (error) {
            toast({ variant: "destructive", title: "Error", description: "Could not delete the submission." });
        }
    };

    const proceedWithSubmission = async (values: z.infer<typeof formSchema>) => {
        setIsSubmitting(true);
        if (!db || !pinnedLocation) { 
            toast({ title: "Database or Location Error", variant: "destructive" }); 
            setIsSubmitting(false); 
            return; 
        }

        const trimmedFrom = values.from.trim();
        const trimmedNotes = values.notes?.trim() || '';
        const newDocIds: string[] = [];

        try {
            for (const route of values.routes) {
                if (!route.to.trim()) continue;
                const newDocRef = await addDoc(collection(db, "communityFares"), {
                    from: trimmedFrom,
                    to: route.to.trim(),
                    fare: route.fare,
                    notes: trimmedNotes,
                    lat: pinnedLocation.lat,
                    lng: pinnedLocation.lng,
                    createdAt: serverTimestamp(),
                    upvotes: 0,
                    downvotes: 0,
                    score: 0,
                });
                newDocIds.push(newDocRef.id);
            }

            setMyFareIds([...myFareIds, ...newDocIds]);
            localStorage.setItem(MY_FARES_KEY, JSON.stringify([...myFareIds, ...newDocIds]));

            toast({ variant: "success", title: "Success!", description: `Submitted ${values.routes.length} new fare(s).` });
            form.reset({ from: '', notes: '', routes: [{ to: '', fare: undefined }] });
            setPinnedLocation(null);
            fetchData();
        } catch (error) {
            toast({ title: "Submission Error", variant: "destructive" });
        } finally {
            setIsSubmitting(false);
            setIsValidationDialogOpen(false);
            setValidationResult(null);
            setIsDuplicateDialogOpen(false);
            setPotentialDuplicate(null);
        }
    };

    const runAIVerification = async (values: z.infer<typeof formSchema>) => {
        setIsSubmitting(true);
        const firstRoute = values.routes[0];
        try {
            const validation = await validateFareSubmission({ from: values.from.trim(), to: firstRoute.to.trim(), fare: firstRoute.fare, currencySymbol: currencySymbol });
            if (validation.isValid) { await proceedWithSubmission(values); }
            else { setValidationResult(validation); setIsValidationDialogOpen(true); }
        } catch (error) {
            // Fallback to submitting directly if AI validation fails
            await proceedWithSubmission(values);
        }
    };

    async function onSubmit(values: z.infer<typeof formSchema>) {
        if (!pinnedLocation) { toast({ title: "Location Required", description: "Please pin the rank's location on the map.", variant: "destructive" }); return; }
        
        const trimmedFrom = values.from.trim().toLowerCase();
        if (values.routes.some(r => r.to.trim().toLowerCase() === trimmedFrom)) { toast({ title: "Invalid Route", description: "Origin and destination cannot be the same.", variant: "destructive" }); return; }
        
        const firstRoute = values.routes[0];
        const duplicate = fares.find(fare => fare.from.toLowerCase() === trimmedFrom && fare.to.toLowerCase() === firstRoute.to.trim().toLowerCase() && Math.abs(fare.fare - firstRoute.fare) <= fare.fare * 0.10);
        if (duplicate) { setPotentialDuplicate(duplicate); setIsDuplicateDialogOpen(true); return; }

        await runAIVerification(values);
    }
    
    const reCenterMap = () => { if (userLocation && map) { map.panTo(userLocation); map.setZoom(14); } };
    
    const filteredFares = useMemo(() => {
        if (!listSearchTerm) {
            return [...fares].sort((a,b) => (b.score || 0) - (a.score || 0));
        }

        const lowercasedTerm = listSearchTerm.toLowerCase();
        
        return fares
            .filter(fare =>
                fare.from.toLowerCase().includes(lowercasedTerm) ||
                fare.to.toLowerCase().includes(lowercasedTerm) ||
                (fare.notes && fare.notes.toLowerCase().includes(lowercasedTerm))
            )
            .map(fare => {
                let distance = Infinity;
                if (userLocation && fare.lat && fare.lng) {
                    distance = getDistance(userLocation.lat, userLocation.lng, fare.lat, fare.lng);
                }
                return { ...fare, distance };
            })
            .sort((a, b) => {
                if (a.distance !== undefined && b.distance !== undefined) {
                    if (a.distance < b.distance) return -1;
                    if (a.distance > b.distance) return 1;
                }
                return (b.score || 0) - (a.score || 0);
            });
    }, [listSearchTerm, fares, userLocation]);

    const notesValue = form.watch('notes');

    const rankSuggestions = useMemo(() => {
        if (!notesValue) return [];
        const uniqueRankNames = Array.from(new Set(ranks.map(r => r.name)));
        return uniqueRankNames.filter(name => name.toLowerCase().includes(notesValue.toLowerCase()));
    }, [notesValue, ranks]);

    const handleSuggestionClick = (rank: Rank) => {
        form.setValue('from', rank.name);
        form.setValue('notes', rank.name);
        setPinnedLocation({ lat: rank.lat, lng: rank.lng });
        setShowSuggestions(false);
        toast({
            variant: "success",
            title: "Rank Selected!",
            description: `${rank.name} has been selected and its location is pinned.`
        });
    };


    if (loadError || !isMapsEnabled) return <Alert variant="destructive"><UIAlertTitle>Map Feature Disabled</UIAlertTitle><AlertDescription>This feature is unavailable. Please configure your Google Maps API key.</AlertDescription></Alert>;
    if (!isMounted) return <div className="flex justify-center items-center h-[65vh]"><Loader2 className="h-8 w-8 animate-spin" /></div>;

    const renderListView = () => {
        const FareCard = ({ fare }: { fare: Fare }) => {
            const isOwner = myFareIds.includes(fare.id);
            const canDelete = isOwner && fare.createdAt?.toDate && (Date.now() - fare.createdAt.toDate().getTime()) < 5 * 60 * 1000;

            return (
                 <Card>
                    <CardContent className="p-4 space-y-3">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="font-semibold text-sm text-muted-foreground">ROUTE</p>
                                <p className="font-bold text-lg">{fare.from} <ArrowRight className="inline h-4 w-4 text-primary"/> {fare.to}</p>
                                {fare.notes && <p className="text-sm text-muted-foreground">Rank: {fare.notes}</p>}
                            </div>
                            <div className="text-right">
                                <p className="font-semibold text-sm text-muted-foreground">FARE</p>
                                <p className="font-bold text-lg font-mono">{currencySymbol}{Number(fare.fare || 0).toFixed(2)}</p>
                            </div>
                        </div>

                         <div className="flex justify-between items-center text-sm">
                            <div className="flex items-center gap-1">
                                <p className={cn("font-bold", fare.score > 0 && "text-green-600", fare.score < 0 && "text-red-600")}>{fare.score}</p>
                                <p className="text-muted-foreground">Votes</p>
                            </div>
                             {fare.distance !== undefined && listSearchTerm && (
                                <div className="text-xs text-muted-foreground">
                                    {fare.distance < 1000
                                        ? `${fare.distance.toFixed(0)} m`
                                        : `${(fare.distance / 1000).toFixed(1)} km`
                                    } away
                                </div>
                            )}
                        </div>

                        <Separator />

                        <div className="flex justify-between items-center">
                            <div className="flex gap-1">
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleVote(fare.id, 'up')}><ThumbsUp className="h-4 w-4 text-green-500"/></Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleVote(fare.id, 'down')}><ThumbsDown className="h-4 w-4 text-red-500"/></Button>
                            </div>
                             <div className="flex gap-1">
                                {canDelete && <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteFare(fare.id)}><Trash2 className="h-4 w-4"/></Button>}
                                {fare.lat && fare.lng && (
                                    <Button asChild variant="outline" size="sm">
                                        <Link href={`https://maps.google.com/?q=${fare.lat},${fare.lng}`} target="_blank" rel="noopener noreferrer">
                                            <Route className="mr-2 h-4 w-4" />
                                            Directions
                                        </Link>
                                    </Button>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            );
        }

        return (
            <div className="space-y-4">
                 <Card className="bg-primary/10 border-primary/30">
                    <CardHeader>
                    <CardTitle>Submit New Fares</CardTitle>
                    <CardDescription>Help the community by adding fares. Add multiple destinations for the same origin rank.</CardDescription>
                    </CardHeader>
                    <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <fieldset className="space-y-4" disabled={isSubmitting}>
                            <FormField
                                control={form.control}
                                name="from"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Origin (Rank Location)</FormLabel>
                                        <FormControl>
                                            <Input 
                                                placeholder="e.g., Rosebank" 
                                                {...field} 
                                                autoComplete="off"
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="notes"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Rank Name</FormLabel>
                                        <div className="relative">
                                            <FormControl>
                                                <Input 
                                                    placeholder="e.g., Bree St Taxi Rank" 
                                                    {...field}
                                                    onFocus={() => setShowSuggestions(true)}
                                                    onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                                                    autoComplete="off"
                                                />
                                            </FormControl>
                                            {showSuggestions && rankSuggestions.length > 0 && notesValue && (
                                                <Card className="absolute top-full mt-1 w-full z-10 max-h-60 overflow-y-auto">
                                                    <CardContent className="p-2">
                                                        {rankSuggestions.map(name => {
                                                            const rankData = ranks.find(r => r.name === name);
                                                            if (!rankData) return null;
                                                            return (
                                                                <div
                                                                    key={rankData.id}
                                                                    className="p-2 hover:bg-accent rounded-md cursor-pointer"
                                                                    onMouseDown={() => handleSuggestionClick(rankData)}
                                                                >
                                                                    {rankData.name}
                                                                </div>
                                                            );
                                                        })}
                                                    </CardContent>
                                                </Card>
                                            )}
                                        </div>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            
                            <div className="space-y-2">
                            <FormLabel>Routes from this Rank</FormLabel>
                            {fields.map((field, index) => (
                                <div key={field.id} className="flex items-end gap-2 p-4 border rounded-md relative bg-background/50">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-grow">
                                        <FormField control={form.control} name={`routes.${index}.to`} render={({ field }) => (<FormItem><FormLabel>Destination</FormLabel><FormControl><Input placeholder="e.g., Sandton" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                        <FormField control={form.control} name={`routes.${index}.fare`} render={({ field }) => (<FormItem><FormLabel>Fare Price ({currencySymbol})</FormLabel><FormControl><Input type="number" step="0.01" placeholder="e.g., 52.00" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />
                                </div>
                                {fields.length > 1 && (<Button type="button" variant="ghost" size="icon" className="text-destructive" onClick={() => remove(index)}><MinusCircle className="h-5 w-5" /><span className="sr-only">Remove route</span></Button>)}
                                </div>
                            ))}
                            <Button type="button" variant="outline" size="sm" onClick={() => append({ to: '', fare: undefined })}><PlusCircle className="mr-2 h-4 w-4" /> Add Another Destination</Button>
                            <FormMessage>{form.formState.errors.routes?.message}</FormMessage>
                            </div>
                            <div className="flex items-center space-x-4">
                            <Dialog open={isSubmitMapOpen} onOpenChange={setIsSubmitMapOpen}>
                                <DialogTrigger asChild><Button type="button" variant="outline" disabled={!isMapsEnabled}><MapPin className="mr-2 h-4 w-4" />{pinnedLocation ? "Location Pinned!" : "Pin Location on Map"}</Button></DialogTrigger>
                                <DialogContent className="max-w-4xl h-[80vh] p-0 flex flex-col"><div className="flex-grow min-h-0"><GoogleDropOffMapPicker onLocationSelect={(loc) => { setPinnedLocation({ lat: loc.lat, lng: loc.lng }); setIsSubmitMapOpen(false); toast({ variant: "success", title: "Location Pinned!", description: loc.name }); }} /></div></DialogContent>
                            </Dialog>
                            {pinnedLocation && <p className="text-sm text-muted-foreground">Pinned at: {pinnedLocation.lat.toFixed(4)}, {pinnedLocation.lng.toFixed(4)}</p>}
                            </div>
                            <Button type="submit" disabled={isSubmitting} className="bg-accent-green/80 hover:bg-accent-green/90 text-white">{isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />} Submit Fare(s)</Button>
                        </fieldset>
                        </form>
                    </Form>
                    </CardContent>
                </Card>
                
                <Card className="bg-accent-green/10 border-accent-green/30">
                    <CardHeader>
                        <CardTitle>Community Fare List</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="relative w-full sm:max-w-xs">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input placeholder="Search fares..." value={listSearchTerm} onChange={(e) => setListSearchTerm(e.target.value)} className="pl-10"/>
                        </div>
                        
                        {/* Mobile View: Cards */}
                        <div className="md:hidden space-y-3">
                            {filteredFares.length > 0 ? filteredFares.map(fare => (
                                <FareCard key={fare.id} fare={fare} />
                            )) : (
                                <div className="text-center text-muted-foreground py-8">No fares found.</div>
                            )}
                        </div>

                        {/* Desktop View: Table */}
                        <div className="hidden md:block rounded-lg border bg-background overflow-hidden">
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader><TableRow><TableHead>Route</TableHead><TableHead>Rank Name</TableHead><TableHead className="text-right">Fare</TableHead><TableHead className="text-center">Votes</TableHead><TableHead>Directions</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                                    <TableBody>
                                        {filteredFares.length === 0 ? <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground h-24">No fares found.</TableCell></TableRow> : filteredFares.map(fare => {
                                            const isOwner = myFareIds.includes(fare.id);
                                            const canDelete = isOwner && fare.createdAt?.toDate && (Date.now() - fare.createdAt.toDate().getTime()) < 5 * 60 * 1000;
                                            return (
                                            <TableRow key={fare.id}>
                                                <TableCell>
                                                <div className="font-medium">{fare.from} <ArrowRight className="inline h-4 w-4 text-primary"/> {fare.to}</div>
                                                {fare.distance !== undefined && listSearchTerm && (
                                                    <div className="text-xs text-muted-foreground">
                                                        {fare.distance < 1000
                                                            ? `${fare.distance.toFixed(0)} m`
                                                            : `${(fare.distance / 1000).toFixed(1)} km`
                                                        } away
                                                    </div>
                                                )}
                                                </TableCell>
                                                <TableCell className="text-muted-foreground">{fare.notes || '–'}</TableCell>
                                                <TableCell className="text-right font-mono">{currencySymbol}{Number(fare.fare || 0).toFixed(2)}</TableCell>
                                                <TableCell className={cn("text-center font-bold", fare.score > 0 && "text-green-600", fare.score < 0 && "text-red-600")}>{fare.score}</TableCell>
                                                <TableCell>
                                                {fare.lat && fare.lng && (
                                                    <Button asChild variant="outline" size="sm">
                                                        <Link href={`https://maps.google.com/?q=${fare.lat},${fare.lng}`} target="_blank" rel="noopener noreferrer">
                                                            <Route className="mr-2 h-4 w-4" />
                                                            View
                                                        </Link>
                                                    </Button>
                                                )}
                                                </TableCell>
                                                <TableCell className="text-right flex gap-1 justify-end">
                                                    {canDelete && <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteFare(fare.id)}><Trash2 className="h-4 w-4"/></Button>}
                                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleVote(fare.id, 'up')}><ThumbsUp className="h-4 w-4 text-green-500"/></Button>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleVote(fare.id, 'down')}><ThumbsDown className="h-4 w-4 text-red-500"/></Button>
                                                </TableCell>
                                            </TableRow>
                                            )
                                        })}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>

                    </CardContent>
                </Card>
            </div>
        );
    }
    
    const renderMapView = () => (
         <div className="relative h-[80vh] w-full rounded-lg overflow-hidden border">
            <GoogleMap mapContainerStyle={{ width: '100%', height: '100%' }} center={center} zoom={14} onLoad={onMapLoad} options={{ streetViewControl: false, mapTypeControl: false, fullscreenControl: false }}>
                {userLocation && <Marker position={userLocation} icon={{ url: userAvatarDataUri, anchor: new window.google.maps.Point(25, 25) }} title="Your Location" />}
                {ranks.map(rank => <Marker key={rank.id} position={{ lat: rank.lat, lng: rank.lng }} onClick={() => setSelectedRank(rank)} icon={{ url: '/assets/taxi_rank_pin.svg', scaledSize: new window.google.maps.Size(40, 40) }} title={rank.name} />)}
                {selectedRank && (
                    <InfoWindow position={{ lat: selectedRank.lat, lng: selectedRank.lng }} onCloseClick={() => setSelectedRank(null)}>
                        <div className="p-2 max-w-xs space-y-2">
                            <h4 className="font-bold text-md text-primary pr-8">{selectedRank.name}</h4>
                            {selectedRank.isVerified && <Badge variant="secondary" className="bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300 border-green-500/50"><Check className="h-3 w-3 mr-1" /> AI-Verified</Badge>}
                            {selectedRank.routes.length > 0 ? (
                                <div><p className="text-sm font-semibold text-muted-foreground">Known Routes:</p><ul className="list-disc list-inside mt-1 text-sm max-h-24 overflow-y-auto">{selectedRank.routes.map((route, i) => <li key={i}>{route.to} ({currencySymbol}{route.fare.toFixed(2)})</li>)}</ul></div>
                            ) : <p className="text-sm text-muted-foreground mt-2">No routes submitted for this rank yet.</p>}
                            <Separator />
                            <Button asChild size="sm" variant="outline"><a href={`https://maps.google.com/?q=${selectedRank.lat},${selectedRank.lng}`} target="_blank" rel="noopener noreferrer"><ArrowRight className="mr-2 h-4 w-4" />Directions</a></Button>
                        </div>
                    </InfoWindow>
                )}
            </GoogleMap>
            <Button className="absolute bottom-4 left-4 z-10 shadow-lg" size="icon" onClick={reCenterMap} disabled={!userLocation}><LocateFixed className="h-5 w-5" /><span className="sr-only">Center on me</span></Button>
        </div>
    );

    return (
        <div className="flex flex-col h-full w-full space-y-4">
            <AlertDialog open={isDuplicateDialogOpen} onOpenChange={setIsDuplicateDialogOpen}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Possible Duplicate Fare</AlertDialogTitle><AlertDialogDescription>A similar fare already exists. Are you sure you want to add this one?</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel onClick={() => setPotentialDuplicate(null)}>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => runAIVerification(form.getValues())}>Submit Anyway</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
            <AlertDialog open={isValidationDialogOpen} onOpenChange={setIsValidationDialogOpen}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle className="flex items-center gap-2"><Wand2 className="text-primary"/>AI Suggestions</AlertDialogTitle><AlertDialogDescription>Our AI has a few suggestions. Please review them.</AlertDialogDescription></AlertDialogHeader><div className="space-y-4 text-sm">{validationResult?.suggestedFrom !== form.getValues('from') || validationResult?.suggestedTo !== form.getValues('routes.0.to') ? (<div><p className="font-semibold">Did you mean...?</p><p className="text-muted-foreground">From: <span className="text-primary font-medium">{validationResult?.suggestedFrom}</span> to <span className="text-primary font-medium">{validationResult?.suggestedTo}</span></p></div>) : null}{validationResult?.warning && (<div><p className="font-semibold">Fare Warning</p><p className="text-muted-foreground">{validationResult.warning}</p></div>)}</div><AlertDialogFooter><AlertDialogCancel onClick={() => setIsSubmitting(false)}>Go Back & Edit</AlertDialogCancel><AlertDialogAction onClick={() => proceedWithSubmission(form.getValues())} disabled={isSubmitting}>{isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}Submit Anyway</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>

            <div className="flex justify-end items-center mb-4">
                <div className="flex items-center gap-1 rounded-md bg-muted p-1">
                    <Button variant={viewMode === 'list' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('list')} className="h-8 px-3"><List className="mr-2 h-4 w-4" />List & Submit</Button>
                    <Button variant={viewMode === 'map' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('map')} className="h-8 px-3"><MapIcon className="mr-2 h-4 w-4" />Map View</Button>
                </div>
            </div>

            {isLoading ? <div className="flex justify-center items-center h-[65vh]"><Loader2 className="h-8 w-8 animate-spin" /></div> : fetchError ? <Alert variant="destructive"><UIAlertTitle>Data Error</UIAlertTitle><AlertDescription>{fetchError}</AlertDescription></Alert> : viewMode === 'map' ? renderMapView() : renderListView()}
        </div>
    );
};

export default RankFinder;

    
