
"use client";

import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import dynamic from 'next/dynamic';
import { getFirebaseServices } from '@/lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, doc, updateDoc, serverTimestamp, deleteDoc, runTransaction, where, getFirestore } from "firebase/firestore";
import { useSettings } from '@/context/SettingsContext';
import { useAuth } from '@/context/AuthContext';
import { formatDistanceToNow } from 'date-fns';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from '@/hooks/use-toast';
import { ThumbsUp, ThumbsDown, ArrowRight, ArrowUpRight, Loader2, Send, Search, MapPin, AlertTriangle, Trash2, Bell, BellOff, Pencil, ArrowUp, ArrowDown } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { cn } from '@/lib/utils';
import { getFcmToken } from '@/lib/firebase';


const GoogleDropOffMapPicker = dynamic(() => import('@/components/GoogleDropOffMapPicker'), {
    ssr: false,
    loading: () => <div className="h-full w-full flex items-center justify-center bg-muted rounded-md"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /> <p className="ml-2">Loading Map...</p></div>
});
const GoogleLocationViewer = dynamic(() => import('@/components/GoogleLocationViewer'), {
    ssr: false,
    loading: () => <div className="h-[400px] w-full flex items-center justify-center bg-muted rounded-md"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
});

interface Fare {
  id: string;
  from: string;
  to: string;
  fare: number;
  notes?: string;
  upvotes: number;
  downvotes: number;
  score: number;
  ownerId: string;
  createdAt: any;
  lat?: number;
  lng?: number;
}

const formSchema = z.object({
  from: z.string().min(2, 'Please enter an origin.'),
  to: z.string().min(2, 'Please enter a destination.'),
  fare: z.coerce.number().positive('Fare must be a positive number.'),
  notes: z.string().optional(),
});

type SortKey = 'score' | 'createdAt' | 'fare';

const { db } = getFirebaseServices();

const CommunityFares = () => {
  const [fares, setFares] = useState<Fare[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('score');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pinnedLocation, setPinnedLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [fareToEdit, setFareToEdit] = useState<Fare | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const { toast } = useToast();
  const { currencySymbol } = useSettings();
  const { user, isAdmin } = useAuth();
  const currentUserId = user?.uid;
  const [isMapsEnabled, setIsMapsEnabled] = useState<boolean | null>(null);
  const [subscriptions, setSubscriptions] = useState<Map<string, string>>(new Map()); // routeKey -> subId
  const [fetchError, setFetchError] = useState<string | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      from: '',
      to: '',
      fare: undefined,
      notes: '',
    },
  });
  
  const editForm = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
  });

  useEffect(() => {
    const mapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    setIsMapsEnabled(!!mapsKey);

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
              ownerId: data.ownerId || '',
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
  
  useEffect(() => {
    if (!currentUserId || !db) return;

    const q = query(collection(db, "subscriptions"), where("userId", "==", currentUserId));
    const unsubscribeSubs = onSnapshot(q, (snapshot) => {
      const newSubs = new Map<string, string>();
      snapshot.forEach(doc => {
        const data = doc.data();
        const routeKey = `${data.from.toLowerCase()}_${data.to.toLowerCase()}`;
        newSubs.set(routeKey, doc.id);
      });
      setSubscriptions(newSubs);
    }, (error) => {
        console.error("Error fetching subscriptions:", error);
        toast({
            title: "Subscription Error",
            description: "Could not fetch your route subscriptions.",
            variant: "destructive",
        });
    });

    return () => unsubscribeSubs();
  }, [currentUserId, toast]);

  const processedFares = useMemo(() => {
    // 1. Filter by search term
    const lowercasedTerm = searchTerm.toLowerCase();
    const filtered = searchTerm
      ? fares.filter(fare =>
          fare.from.toLowerCase().includes(lowercasedTerm) ||
          fare.to.toLowerCase().includes(lowercasedTerm) ||
          (fare.notes && fare.notes.toLowerCase().includes(lowercasedTerm))
        )
      : [...fares]; // Create a mutable copy

    // 2. Sort the filtered results
    filtered.sort((a, b) => {
      let comparison = 0;
      
      if (sortKey === 'createdAt') {
        const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
        const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
        comparison = timeA - timeB;
      } else { // 'score' or 'fare'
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
      const result = await runTransaction(db, async (transaction) => {
        const fareDoc = await transaction.get(fareRef);
        if (!fareDoc.exists()) {
          return 'not_found';
        }

        const data = fareDoc.data();
        const currentUpvotes = data.upvotes || 0;
        const currentDownvotes = data.downvotes || 0;

        if (type === 'down') {
          const newDownvotes = currentDownvotes + 1;
          if (newDownvotes >= 5 && !isAdmin) { // Admins can't auto-delete
            transaction.delete(fareRef);
            return 'deleted';
          } else {
            const newScore = currentUpvotes - newDownvotes;
            transaction.update(fareRef, { downvotes: newDownvotes, score: newScore });
            return 'updated';
          }
        } else { // type === 'up'
          const newUpvotes = currentUpvotes + 1;
          const newScore = newUpvotes - currentDownvotes;
          transaction.update(fareRef, { upvotes: newUpvotes, score: newScore });
          return 'updated';
        }
      });
      
      if (result === 'deleted') {
        toast({
          title: "Fare Removed",
          description: "This fare was removed due to multiple downvotes.",
          duration: 5000,
        });
      } else if (result === 'not_found') {
        toast({
            title: "Fare Already Gone",
            description: "Looks like this fare was deleted by someone else.",
            variant: "destructive"
        })
      }

    } catch (error) {
      console.error("Error voting with transaction:", error);
      toast({ title: "Error", description: "Could not register your vote. Please try again.", variant: "destructive" });
    }
  };

  const handleEditClick = (fare: Fare) => {
    setFareToEdit(fare);
    editForm.reset({
      from: fare.from,
      to: fare.to,
      fare: fare.fare,
      notes: fare.notes,
    });
    setIsEditDialogOpen(true);
  };
  
  const handleDelete = async (id: string) => {
    if (!db) {
      toast({ title: "Feature Unavailable", description: "Deletion is disabled.", variant: "destructive" });
      return;
    }
    try {
      await deleteDoc(doc(db, "communityFares", id));
      toast({ title: "Success", description: "The fare submission has been deleted." });
    } catch (error) {
      console.error("Error deleting fare:", error);
      toast({ title: "Error", description: "Could not delete the fare.", variant: "destructive" });
    }
  };

  const handleSubscribe = async (from: string, to: string) => {
    if (!currentUserId || !db) {
        toast({ title: "Please sign in to subscribe.", variant: "destructive"});
        return;
    }
    const fromLower = from.toLowerCase();
    const toLower = to.toLowerCase();
    const routeKey = `${fromLower}_${toLower}`;
    if (subscriptions.has(routeKey)) return;

    try {
        const token = await getFcmToken();
        await addDoc(collection(db, "subscriptions"), {
            userId: currentUserId,
            from: fromLower,
            to: toLower,
            createdAt: serverTimestamp(),
            fcmToken: token || null
        });
        toast({ variant: "success", title: "Subscribed!", description: `You'll be notified of new fares for this route.`});
    } catch (error) {
        console.error("Error subscribing:", error);
        toast({ title: "Error", description: "Could not subscribe.", variant: "destructive"});
    }
  };

  const handleUnsubscribe = async (from: string, to: string) => {
    const fromLower = from.toLowerCase();
    const toLower = to.toLowerCase();
    const routeKey = `${fromLower}_${toLower}`;
    const subId = subscriptions.get(routeKey);

    if (!subId || !db) return;

    try {
        await deleteDoc(doc(db, "subscriptions", subId));
        toast({ title: "Unsubscribed", description: "You will no longer receive alerts for this route."});
    } catch (error) {
        console.error("Error unsubscribing:", error);
        toast({ title: "Error", description: "Could not unsubscribe.", variant: "destructive"});
    }
  };

  async function onUpdate(values: z.infer<typeof formSchema>) {
    if (!fareToEdit || !db) return;

    setIsSubmitting(true);
    try {
      const fareRef = doc(db, "communityFares", fareToEdit.id);
      await updateDoc(fareRef, {
        ...values,
        from: values.from.trim(),
        to: values.to.trim(),
        notes: values.notes?.trim() || '',
      });

      toast({
        variant: "success",
        title: "Success!",
        description: "The fare has been updated.",
      });
      setIsEditDialogOpen(false);
      setFareToEdit(null);
    } catch (error) {
      console.error("Error updating fare:", error);
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
      toast({
        title: "Update Error",
        description: `Could not update the fare. Details: ${errorMessage}`,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!currentUserId) {
        toast({
            title: "Please Sign In",
            description: "You must be signed in to submit a fare.",
            variant: "destructive",
        });
        return;
    }
    
    if (!db) {
        toast({
            title: "Database Not Available",
            description: "Cannot submit fare, Firebase is not configured.",
            variant: "destructive",
        });
        return;
    }
    
    const trimmedFrom = values.from.trim();
    const trimmedTo = values.to.trim();
    const trimmedNotes = values.notes?.trim() || '';

    if (trimmedFrom.toLowerCase() === trimmedTo.toLowerCase()) {
        toast({
            title: "Invalid Route",
            description: "Origin and destination cannot be the same.",
            variant: "destructive",
        });
        return;
    }

    const isDuplicate = fares.some(
      (fare) =>
        fare.from.toLowerCase() === trimmedFrom.toLowerCase() &&
        fare.to.toLowerCase() === trimmedTo.toLowerCase() &&
        fare.fare === values.fare &&
        (fare.notes || '').toLowerCase() === trimmedNotes.toLowerCase()
    );

    if (isDuplicate) {
      toast({
        title: "Duplicate Fare",
        description: "This exact fare has already been submitted.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const fareData = {
        ...values,
        from: trimmedFrom,
        to: trimmedTo,
        notes: trimmedNotes,
        ...(pinnedLocation && { lat: pinnedLocation.lat, lng: pinnedLocation.lng }),
        ownerId: currentUserId,
        createdAt: serverTimestamp(),
        upvotes: 0,
        downvotes: 0,
        score: 0,
      };

      await addDoc(collection(db, "communityFares"), fareData);

      toast({
        variant: "success",
        title: "Success!",
        description: "Your fare has been submitted to the community.",
      });
      form.reset();
      setPinnedLocation(null);
    } catch (error) {
      console.error("Error during form submission:", error);
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
      toast({
        title: "Submission Error",
        description: `Could not submit your fare. Please check your connection or Firebase configuration. Details: ${errorMessage}`,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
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
                <TableHead className="text-center">Subscribe</TableHead>
                <TableHead className="text-center">Votes</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {processedFares.length === 0 ? (
                 <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground h-24">
                      {searchTerm ? "No fares match your search." : "No community fares submitted yet. Be the first!"}
                    </TableCell>
                  </TableRow>
              ) : (
                processedFares.map((fare) => {
                  const score = fare.score || 0;
                  const routeKey = `${fare.from.toLowerCase()}_${fare.to.toLowerCase()}`;
                  const isSubscribed = subscriptions.has(routeKey);
                  const submittedDate = fare.createdAt?.toDate ? formatDistanceToNow(fare.createdAt.toDate(), { addSuffix: true }) : 'N/A';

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
                                  <a href={`https://www.google.com/maps/search/?api=1&query=${fare.lat},${fare.lng}`} rel="noopener noreferrer">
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
                      <TableCell className="text-center">
                        <Button variant="ghost" size="icon" onClick={() => isSubscribed ? handleUnsubscribe(fare.from, fare.to) : handleSubscribe(fare.from, fare.to)} disabled={!db || !currentUserId} title={isSubscribed ? 'Unsubscribe' : 'Subscribe'}>
                            {isSubscribed ? <BellOff className="h-5 w-5 text-primary" /> : <Bell className="h-5 w-5 text-muted-foreground" />}
                        </Button>
                      </TableCell>
                      <TableCell className={cn("text-center font-bold", score > 0 && "text-green-600", score < 0 && "text-red-600")}>
                        {score}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className='flex gap-1 justify-end items-center'>
                           {(isAdmin || (currentUserId && fare.ownerId === currentUserId)) && (
                             <>
                                <Button variant="ghost" size="icon" className="w-8 h-8 text-muted-foreground hover:text-primary" onClick={() => handleEditClick(fare)} title="Edit submission">
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="w-8 h-8 text-destructive hover:bg-destructive/10 hover:text-destructive">
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        This will permanently delete this fare submission. This action cannot be undone.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        className={buttonVariants({ variant: "destructive" })}
                                        onClick={() => handleDelete(fare.id)}
                                      >
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </>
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
              const routeKey = `${fare.from.toLowerCase()}_${fare.to.toLowerCase()}`;
              const isSubscribed = subscriptions.has(routeKey);
              const submittedDate = fare.createdAt?.toDate ? formatDistanceToNow(fare.createdAt.toDate(), { addSuffix: true }) : 'N/A';
              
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
                      <Button variant="ghost" size="icon" onClick={() => isSubscribed ? handleUnsubscribe(fare.from, fare.to) : handleSubscribe(fare.from, fare.to)} disabled={!db || !currentUserId} title={isSubscribed ? 'Unsubscribe' : 'Subscribe'}>
                        {isSubscribed ? <BellOff className="h-5 w-5 text-primary" /> : <Bell className="h-5 w-5 text-muted-foreground" />}
                      </Button>
                      {(isAdmin || (currentUserId && fare.ownerId === currentUserId)) && (
                        <>
                          <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary" onClick={() => handleEditClick(fare)} title="Edit"><Pencil className="h-4 w-4" /></Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>This will permanently delete this fare submission.</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction className={buttonVariants({ variant: "destructive" })} onClick={() => handleDelete(fare.id)}>Delete</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </>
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
      <Card>
        <CardHeader>
          <CardTitle>Submit a New Fare</CardTitle>
          <CardDescription>Help the community by adding a fare you've paid. You can optionally pin the location on a map.</CardDescription>
        </CardHeader>
        <CardContent>
           {!currentUserId && (
            <Alert variant="destructive" className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Sign In Required</AlertTitle>
              <AlertDescription>
                Please sign in to submit a fare and contribute to the community.
              </AlertDescription>
            </Alert>
          )}
           {isMapsEnabled === false && (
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
              <fieldset disabled={!db || isSubmitting || !currentUserId} className="space-y-6">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="from" render={({ field }) => (
                      <FormItem><FormLabel>Origin</FormLabel><FormControl><Input placeholder="e.g., Rosebank" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="to" render={({ field }) => (
                      <FormItem><FormLabel>Destination</FormLabel><FormControl><Input placeholder="e.g., Sandton" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="fare" render={({ field }) => (
                      <FormItem><FormLabel>Fare Price ({currencySymbol})</FormLabel><FormControl><Input type="number" step="0.01" placeholder="e.g., 52.00" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="notes" render={({ field }) => (
                      <FormItem><FormLabel>Rank Name</FormLabel><FormControl><Input placeholder="e.g., Bree St Taxi Rank" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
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

                <Button type="submit" disabled={isSubmitting || !db || !currentUserId}>
                  {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                  Submit Fare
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
      
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Edit Fare</DialogTitle>
                <DialogDescription>
                    Make changes to this fare submission. Click save when you're done.
                </DialogDescription>
            </DialogHeader>
            <Form {...editForm}>
                <form onSubmit={editForm.handleSubmit(onUpdate)} className="space-y-4">
                    <fieldset disabled={!db || isSubmitting} className="space-y-4">
                        <FormField control={editForm.control} name="from" render={({ field }) => (
                            <FormItem><FormLabel>Origin</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={editForm.control} name="to" render={({ field }) => (
                            <FormItem><FormLabel>Destination</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={editForm.control} name="fare" render={({ field }) => (
                            <FormItem><FormLabel>Fare Price ({currencySymbol})</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={editForm.control} name="notes" render={({ field }) => (
                            <FormItem><FormLabel>Rank Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                    </fieldset>
                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={() => setIsEditDialogOpen(false)}>Cancel</Button>
                        <Button type="submit" disabled={isSubmitting || !db}>
                            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                            Save Changes
                        </Button>
                    </DialogFooter>
                </form>
            </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CommunityFares;
