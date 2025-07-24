
"use client";

import { useState, useEffect, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import dynamic from 'next/dynamic';
import { db } from '@/lib/firebase';
import { writeBatch } from "firebase/firestore";
import { collection, addDoc, query, orderBy, onSnapshot, doc, updateDoc, serverTimestamp, deleteDoc, runTransaction } from "firebase/firestore";
import { useSettings } from '@/context/SettingsContext';
import { formatDistanceToNow } from 'date-fns';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';
import { ThumbsUp, ThumbsDown, ArrowRight, ArrowUpRight, Loader2, Send, Search, MapPin, AlertTriangle, ArrowUp, ArrowDown, Trash2, Wand2, PlusCircle, MinusCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { validateFareSubmission, type ValidateFareOutput } from '@/ai/flows/validate-fare-submission-flow';


const GoogleDropOffMapPicker = dynamic(() => import('@/components/GoogleDropOffMapPicker'), {
    ssr: false,
    loading: () => <div className="h-full w-full flex items-center justify-center bg-muted rounded-md"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /> <p className="ml-2">Loading Map...</p></div>
});
const GoogleLocationViewer = dynamic(() => import('@/components/GoogleLocationViewer'), {
    ssr: false,
    loading: () => <div className="h-[400px] w-full flex items-center justify-center bg-muted rounded-md"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
});

const MY_FARES_KEY = 'my_community_fares';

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
}

const formSchema = z.object({
  from: z.string().min(2, 'Please enter an origin.'),
  notes: z.string().optional(),
  routes: z.array(z.object({
    to: z.string().min(2, 'Please enter a destination.'),
    fare: z.coerce.number().positive('Fare must be a positive number.'),
  })).min(1, 'Please add at least one destination.'),
});

type SortKey = 'score' | 'createdAt' | 'fare';

const CommunityFares = () => {
  const [fares, setFares] = useState<Fare[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('score');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pinnedLocation, setPinnedLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const { toast } = useToast();
  const { currencySymbol } = useSettings();
  const isMapsEnabled = !!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [myFareIds, setMyFareIds] = useState<string[]>([]);
  
  const [validationResult, setValidationResult] = useState<ValidateFareOutput | null>(null);
  const [isValidationDialogOpen, setIsValidationDialogOpen] = useState(false);
  const [potentialDuplicate, setPotentialDuplicate] = useState<Fare | null>(null);
  const [isDuplicateDialogOpen, setIsDuplicateDialogOpen] = useState(false);


  useEffect(() => {
    try {
        const storedIds = localStorage.getItem(MY_FARES_KEY);
        if (storedIds) {
            setMyFareIds(JSON.parse(storedIds));
        }
    } catch (error) {
        console.error("Failed to load fare IDs from local storage", error);
    }
  }, []);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      from: '',
      notes: '',
      routes: [{ to: '', fare: undefined }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "routes",
  });

  useEffect(() => {
    if (!db) {
        setIsLoading(false);
        setFetchError("This feature is unavailable. Please configure Firebase.");
        return;
    }
    const q = query(collection(db, "communityFares"), orderBy("createdAt", "desc"));
    const unsubscribeFares = onSnapshot(q, (querySnapshot) => {
      const faresData: Fare[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data.to && data.to !== 'N/A' && data.fare > 0) {
            faresData.push({ 
              id: doc.id,
              from: data.from || '',
              to: data.to || '',
              fare: Number(data.fare) || 0,
              notes: data.notes || '',
              upvotes: data.upvotes || 0,
              downvotes: data.downvotes || 0,
              score: data.score || 0,
              createdAt: data.createdAt,
              lat: data.lat,
              lng: data.lng,
            } as Fare);
        }
      });
      setFares(faresData);
      setFetchError(null);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching community fares: ", error);
      setFetchError("Could not load community fares. The database may be configured to require sign-in to view this content.");
      setIsLoading(false);
    });

    return () => unsubscribeFares();
  }, []);

  const processedFares = useMemo(() => {
    const lowercasedTerm = searchTerm.toLowerCase();
    const filtered = searchTerm
      ? fares.filter(fare =>
          fare.from.toLowerCase().includes(lowercasedTerm) ||
          fare.to.toLowerCase().includes(lowercasedTerm) ||
          (fare.notes && fare.notes.toLowerCase().includes(lowercasedTerm))
        )
      : [...fares];

    filtered.sort((a, b) => {
      let comparison = 0;
      
      if (sortKey === 'createdAt') {
        const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
        const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
        comparison = timeA - timeB;
      } else {
        const numA = a[sortKey] ?? 0;
        const numB = b[sortKey] ?? 0;
        comparison = numA - numB;
      }
      
      return sortDirection === 'desc' ? -comparison : comparison;
    });

    return filtered;
  }, [fares, searchTerm, sortKey, sortDirection]);

  const handleVote = async (id: string, type: 'up' | 'down') => {
    if (!db) {
      toast({ title: "Feature Unavailable", description: "Voting is disabled because Firebase is not configured.", variant: "destructive" });
      return;
    }
    const fareRef = doc(db, "communityFares", id);

    try {
      await runTransaction(db, async (transaction) => {
        const fareDoc = await transaction.get(fareRef);
        if (!fareDoc.exists()) {
          throw new Error("Document does not exist!");
        }

        const data = fareDoc.data();
        const upvotes = type === 'up' ? (data.upvotes || 0) + 1 : data.upvotes || 0;
        const downvotes = type === 'down' ? (data.downvotes || 0) + 1 : data.downvotes || 0;
        const score = upvotes - downvotes;

        transaction.update(fareRef, { upvotes, downvotes, score });
      });
    } catch (error) {
      console.error("Error voting with transaction:", error);
      toast({ title: "Error", description: "Could not register your vote. Please try again.", variant: "destructive" });
    }
  };

  const handleDeleteFare = async (id: string) => {
    if (!db) return;
    try {
        await deleteDoc(doc(db, "communityFares", id));
        const newIds = myFareIds.filter(fid => fid !== id);
        setMyFareIds(newIds);
        localStorage.setItem(MY_FARES_KEY, JSON.stringify(newIds));
        toast({
            variant: "success",
            title: "Success",
            description: "Your submission has been deleted."
        });
    } catch (error) {
        console.error("Error deleting fare:", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Could not delete the submission. The 5-minute deletion window may have passed."
        });
    }
  };

  const proceedWithSubmission = async (values: z.infer<typeof formSchema>) => {
    setIsSubmitting(true);
    if (!db) {
      toast({ title: "Database Error", description: "Cannot connect to the database.", variant: "destructive" });
      setIsSubmitting(false);
      return;
    }

    const trimmedFrom = values.from.trim();
    const trimmedNotes = values.notes?.trim() || '';
    const newDocIds: string[] = [];

    try {
        const batch = writeBatch(db);

        values.routes.forEach(route => {
            const trimmedTo = route.to.trim();
            if (!trimmedTo) return;

            const newFareRef = doc(collection(db, "communityFares"));
            newDocIds.push(newFareRef.id);
            
            const fareData = {
                from: trimmedFrom,
                to: trimmedTo,
                fare: route.fare,
                notes: trimmedNotes,
                ...(pinnedLocation && { lat: pinnedLocation.lat, lng: pinnedLocation.lng }),
                createdAt: serverTimestamp(),
                upvotes: 0,
                downvotes: 0,
                score: 0,
            };
            batch.set(newFareRef, fareData);
        });

        await batch.commit();

        const newIds = [...myFareIds, ...newDocIds];
        setMyFareIds(newIds);
        localStorage.setItem(MY_FARES_KEY, JSON.stringify(newIds));

        toast({ variant: "success", title: "Success!", description: `Submitted ${values.routes.length} new fare(s) to the community.` });
        form.reset({ from: '', notes: '', routes: [{ to: '', fare: undefined }]});
        setPinnedLocation(null);
    } catch (error) {
        console.error("Error during batch submission:", error);
        const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
        toast({ title: "Submission Error", description: `Could not submit your fares. ${errorMessage}`, variant: "destructive" });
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
    // For now, let's validate the first route as a sample.
    const firstRoute = values.routes[0];
     try {
      const validation = await validateFareSubmission({
        from: values.from.trim(),
        to: firstRoute.to.trim(),
        fare: firstRoute.fare,
        currencySymbol: currencySymbol,
      });

      if (validation.isValid) {
        await proceedWithSubmission(values);
      } else {
        setValidationResult(validation);
        setIsValidationDialogOpen(true);
        // Keep isSubmitting true to show loading state on dialog buttons
      }
    } catch (error) {
        console.error("Error during validation:", error);
        toast({ title: "Validation Error", description: "Could not validate the submission. Submitting as is.", variant: "destructive"});
        await proceedWithSubmission(values);
    }
  }


  async function onSubmit(values: z.infer<typeof formSchema>) {
    const trimmedFrom = values.from.trim().toLowerCase();
    
    // Check for self-referential routes
    if (values.routes.some(r => r.to.trim().toLowerCase() === trimmedFrom)) {
        toast({ title: "Invalid Route", description: "Origin and destination cannot be the same.", variant: "destructive" });
        return;
    }
    
    // Simple duplicate check on the first route entered
    const firstRoute = values.routes[0];
    const trimmedTo = firstRoute.to.trim().toLowerCase();
    const fareTolerance = 0.10; // 10%
    const duplicate = fares.find(fare => {
        const isSameRoute = fare.from.toLowerCase() === trimmedFrom && fare.to.toLowerCase() === trimmedTo;
        if (!isSameRoute) return false;

        const priceDifference = Math.abs(fare.fare - firstRoute.fare);
        const toleranceAmount = fare.fare * fareTolerance;
        
        return priceDifference <= toleranceAmount;
    });

    if (duplicate) {
        setPotentialDuplicate(duplicate);
        setIsDuplicateDialogOpen(true);
        return;
    }

    await runAIVerification(values);
  }

  const renderContent = () => {
    if (isLoading) {
      return (
          <div className="flex justify-center items-center h-40">
              <Loader2 className="h-8 w-8 animate-spin" />
          </div>
      );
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
        {/* Desktop Table View */}
        <div className="rounded-lg border hidden md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[30%]">Route</TableHead>
                <TableHead>Rank Name</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead className="text-right">Est. Fare</TableHead>
                <TableHead className="text-center">Location</TableHead>
                <TableHead className="text-center">Votes</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {processedFares.length === 0 ? (
                 <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground h-24">
                      {searchTerm ? "No fares match your search." : "No community fares submitted yet. Be the first!"}
                    </TableCell>
                  </TableRow>
              ) : (
                processedFares.map((fare) => {
                  const score = fare.score || 0;
                  const submittedDate = fare.createdAt?.toDate ? formatDistanceToNow(fare.createdAt.toDate(), { addSuffix: true }) : 'N/A';
                  const isOwner = myFareIds.includes(fare.id);
                  const canDelete = isOwner && fare.createdAt?.toDate && (Date.now() - fare.createdAt.toDate().getTime()) < 5 * 60 * 1000;

                  return (
                    <TableRow key={fare.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <span>{fare.from}</span>
                          <ArrowRight className="h-4 w-4 text-primary" />
                          <span>{fare.to}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{fare.notes || '–'}</TableCell>
                      <TableCell className="text-muted-foreground text-xs">{submittedDate}</TableCell>
                      <TableCell className="text-right font-mono text-foreground">{currencySymbol}{Number(fare.fare || 0).toFixed(2)}</TableCell>
                       <TableCell className="text-center">
                        {isMapsEnabled && fare.lat && fare.lng ? (
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="text-primary hover:text-primary/80">
                                <MapPin className="h-5 w-5" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Fare Location</DialogTitle>
                                <DialogDescription>
                                  {fare.from} to {fare.to}
                                </DialogDescription>
                              </DialogHeader>
                              <GoogleLocationViewer lat={fare.lat} lng={fare.lng} />
                              <DialogFooter className="sm:justify-start">
                                <Button asChild>
                                  <a href={`https://www.google.com/maps/search/?api=1&query=${fare.lat},${fare.lng}`} target="_blank" rel="noopener noreferrer">
                                      <ArrowUpRight className="mr-2 h-4 w-4" />
                                      View in Maps
                                  </a>
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        ) : (
                          <span className="text-muted-foreground"> – </span>
                        )}
                      </TableCell>
                      <TableCell className={cn("text-center font-bold", score > 0 && "text-green-600", score < 0 && "text-red-600")}>
                        {score}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className='flex gap-1 justify-end items-center'>
                          {canDelete && (
                            <Button variant="ghost" size="icon" className='w-8 h-8 text-destructive' onClick={() => handleDeleteFare(fare.id)}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" className='w-8 h-8' onClick={() => handleVote(fare.id, 'up')} disabled={!db}>
                            <ThumbsUp className="h-4 w-4 text-green-500" />
                          </Button>
                          <Button variant="ghost" size="icon" className='w-8 h-8' onClick={() => handleVote(fare.id, 'down')} disabled={!db}>
                            <ThumbsDown className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Mobile Card View */}
        <div className="space-y-4 md:hidden">
            {processedFares.length === 0 ? (
            <div className="text-center text-muted-foreground h-24 flex items-center justify-center">
              {searchTerm ? "No fares match your search." : "No community fares submitted yet."}
            </div>
          ) : (
            processedFares.map((fare) => {
              const score = fare.score || 0;
              const submittedDate = fare.createdAt?.toDate ? formatDistanceToNow(fare.createdAt.toDate(), { addSuffix: true }) : 'N/A';
              const isOwner = myFareIds.includes(fare.id);
              const canDelete = isOwner && fare.createdAt?.toDate && (Date.now() - fare.createdAt.toDate().getTime()) < 5 * 60 * 1000;

              return (
                <Card key={fare.id} className="bg-card">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <CardTitle className="flex flex-col gap-1 text-base">
                        <span className="capitalize">{fare.from}</span>
                        <ArrowRight className="h-4 w-4 text-primary" />
                        <span className="capitalize">{fare.to}</span>
                      </CardTitle>
                      <span className="font-mono text-lg text-foreground">{currencySymbol}{Number(fare.fare || 0).toFixed(2)}</span>
                    </div>
                    <CardDescription>
                      Rank: {fare.notes || '–'} &bull; Submitted {submittedDate}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex justify-between items-center">
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => handleVote(fare.id, 'up')} disabled={!db}><ThumbsUp className="h-4 w-4 text-green-500" /></Button>
                      <span className={cn("font-bold text-sm", score > 0 && "text-green-600", score < 0 && "text-red-600")}>{score}</span>
                      <Button variant="ghost" size="icon" onClick={() => handleVote(fare.id, 'down')} disabled={!db}><ThumbsDown className="h-4 w-4 text-red-500" /></Button>
                    </div>
                    <div className="flex items-center gap-1">
                       {canDelete && (
                            <Button variant="ghost" size="icon" className='text-destructive' onClick={() => handleDeleteFare(fare.id)}>
                                <Trash2 className="h-5 w-5" />
                            </Button>
                        )}
                      {isMapsEnabled && fare.lat && fare.lng && (
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-primary hover:text-primary/80"><MapPin className="h-5 w-5" /></Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Fare Location</DialogTitle>
                              <DialogDescription>{fare.from} to {fare.to}</DialogDescription>
                            </DialogHeader>
                            <GoogleLocationViewer lat={fare.lat} lng={fare.lng} />
                          </DialogContent>
                        </Dialog>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })
          )}
        </div>
      </>
    );
  }

  return (
    <div className="space-y-8">
      <AlertDialog open={isDuplicateDialogOpen} onOpenChange={setIsDuplicateDialogOpen}>
          <AlertDialogContent>
              <AlertDialogHeader>
                  <AlertDialogTitle>Possible Duplicate Fare</AlertDialogTitle>
                  <AlertDialogDescription>
                      A very similar fare for this route already exists with a price of {currencySymbol}{potentialDuplicate?.fare.toFixed(2)}. Are you sure you want to add this one?
                  </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                  <AlertDialogCancel onClick={() => setPotentialDuplicate(null)}>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => runAIVerification(form.getValues())}>
                      Submit Anyway
                  </AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isValidationDialogOpen} onOpenChange={setIsValidationDialogOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                    <Wand2 className="text-primary" />
                    AI Suggestions
                </AlertDialogTitle>
                <AlertDialogDescription>
                    Our AI has a few suggestions for your first route. Please review them before submitting.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-4 text-sm">
                {validationResult?.suggestedFrom !== form.getValues('from') || validationResult?.suggestedTo !== form.getValues('routes.0.to') ? (
                    <div>
                        <p className="font-semibold">Did you mean...?</p>
                        <p className="text-muted-foreground">
                            From: <span className="text-primary font-medium">{validationResult?.suggestedFrom}</span> to <span className="text-primary font-medium">{validationResult?.suggestedTo}</span>
                        </p>
                    </div>
                ) : null}
                {validationResult?.warning && (
                     <div>
                        <p className="font-semibold">Fare Warning</p>
                        <p className="text-muted-foreground">{validationResult.warning}</p>
                    </div>
                )}
            </div>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setIsSubmitting(false)}>Go Back & Edit</AlertDialogCancel>
                <AlertDialogAction onClick={() => proceedWithSubmission(form.getValues())} disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Submit Anyway
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Card>
        <CardHeader>
          <CardTitle>Submit New Fares</CardTitle>
          <CardDescription>Help the community by adding fares. Add multiple destinations for the same origin rank.</CardDescription>
        </CardHeader>
        <CardContent>
           {!isMapsEnabled && (
            <Alert variant="destructive" className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Map Features Disabled</AlertTitle>
              <AlertDescription>
                Location pinning is unavailable. Please configure the Google Maps API key in your environment variables.
              </AlertDescription>
            </Alert>
          )}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <fieldset className="space-y-6" disabled={isSubmitting}>
                <div className="space-y-4 p-4 border rounded-md">
                     <FormField control={form.control} name="from" render={({ field }) => (
                      <FormItem><FormLabel>Origin (Rank Location)</FormLabel><FormControl><Input placeholder="e.g., Rosebank" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                     <FormField control={form.control} name="notes" render={({ field }) => (
                      <FormItem><FormLabel>Rank Name (Optional)</FormLabel><FormControl><Input placeholder="e.g., Bree St Taxi Rank" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                
                <div className="space-y-4">
                  <FormLabel>Routes</FormLabel>
                   {fields.map((field, index) => (
                    <div key={field.id} className="flex items-end gap-2 p-4 border rounded-md relative">
                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-grow">
                            <FormField
                                control={form.control}
                                name={`routes.${index}.to`}
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Destination</FormLabel>
                                        <FormControl><Input placeholder="e.g., Sandton" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name={`routes.${index}.fare`}
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Fare Price ({currencySymbol})</FormLabel>
                                        <FormControl><Input type="number" step="0.01" placeholder="e.g., 52.00" {...field} value={field.value ?? ''} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                       </div>
                        {fields.length > 1 && (
                            <Button type="button" variant="ghost" size="icon" className="text-destructive" onClick={() => remove(index)}>
                                <MinusCircle className="h-5 w-5" />
                                <span className="sr-only">Remove route</span>
                            </Button>
                        )}
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={() => append({ to: '', fare: undefined })}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Another Destination
                  </Button>
                  <FormMessage>{form.formState.errors.routes?.message}</FormMessage>
                </div>


                <div className="flex items-center space-x-4">
                  <Dialog open={isMapOpen} onOpenChange={setIsMapOpen}>
                    <DialogTrigger asChild>
                      <Button type="button" variant="outline" disabled={!isMapsEnabled}>
                        <MapPin className="mr-2 h-4 w-4" />
                        {pinnedLocation ? "Location Pinned!" : "Pin Location on Map"}
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl h-[80vh] p-0 flex flex-col">
                      <DialogHeader className="p-4 border-b">
                        <DialogTitle>Pin Fare Location</DialogTitle>
                        <DialogDescription>Search for an address or use the map to select a precise location for your fare submission.</DialogDescription>
                      </DialogHeader>
                      <div className="flex-grow min-h-0">
                        <GoogleDropOffMapPicker onLocationSelect={(loc) => {
                          setPinnedLocation({ lat: loc.lat, lng: loc.lng });
                          setIsMapOpen(false);
                          toast({ variant: "success", title: "Location Pinned!", description: loc.name });
                        }} />
                      </div>
                    </DialogContent>
                  </Dialog>
                  {pinnedLocation && (
                    <p className="text-sm text-muted-foreground">
                      Pinned at: {pinnedLocation.lat.toFixed(4)}, {pinnedLocation.lng.toFixed(4)}
                    </p>
                  )}
                </div>

                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                  Submit Fare(s)
                </Button>
              </fieldset>
            </form>
          </Form>
        </CardContent>
      </Card>
      
      <div className="space-y-4">
        <h3 className="text-xl font-semibold">Community Fare List</h3>
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search fares..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2 self-end sm:self-center">
                <span className="text-sm text-muted-foreground shrink-0">Sort by:</span>
                <Select
                    value={sortKey}
                    onValueChange={(value) => setSortKey(value as SortKey)}
                >
                    <SelectTrigger className="w-[120px]">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="score">Rating</SelectItem>
                        <SelectItem value="createdAt">Date</SelectItem>
                        <SelectItem value="fare">Price</SelectItem>
                    </SelectContent>
                </Select>
                <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'))}
                >
                    {sortDirection === 'desc' ? <ArrowDown className="h-4 w-4" /> : <ArrowUp className="h-4 w-4" />}
                    <span className="sr-only">Toggle sort direction</span>
                </Button>
            </div>
        </div>

        {renderContent()}

      </div>
    </div>
  );
};

export default CommunityFares;
