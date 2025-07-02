"use client";

import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { db, getAuthenticatedUser } from '@/lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, doc, updateDoc, increment, serverTimestamp } from "firebase/firestore";
import type { User } from 'firebase/auth';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { ThumbsUp, ThumbsDown, ArrowRight, Loader2, Send, Search } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { cn } from '@/lib/utils';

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
}

const formSchema = z.object({
  from: z.string().min(2, 'Please enter an origin.'),
  to: z.string().min(2, 'Please enter a destination.'),
  fare: z.coerce.number().positive('Fare must be a positive number.'),
  notes: z.string().optional(),
});

const CommunityFares = () => {
  const [fares, setFares] = useState<Fare[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      from: '',
      to: '',
      fare: undefined,
      notes: '',
    },
  });

  useEffect(() => {
    if (!db) return;
    const q = query(collection(db, "communityFares"), orderBy("score", "desc"));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const faresData: Fare[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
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
        } as Fare);
      });
      setFares(faresData);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching community fares: ", error);
      toast({
        title: "Error",
        description: "Could not fetch community fares. Please try again later.",
        variant: "destructive",
      });
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);

  const filteredFares = useMemo(() => {
    const lowercasedTerm = searchTerm.toLowerCase();
    if (!lowercasedTerm) {
      return fares;
    }
    return fares.filter(fare =>
      fare.from.toLowerCase().includes(lowercasedTerm) ||
      fare.to.toLowerCase().includes(lowercasedTerm) ||
      (fare.notes && fare.notes.toLowerCase().includes(lowercasedTerm))
    );
  }, [fares, searchTerm]);

  const handleVote = async (id: string, type: 'up' | 'down') => {
    if (!db) return;
    try {
      const fareRef = doc(db, "communityFares", id);
      const incrementValue = type === 'up' ? 1 : -1;
      await updateDoc(fareRef, {
        upvotes: increment(type === 'up' ? 1 : 0),
        downvotes: increment(type === 'down' ? 1 : 0),
        score: increment(incrementValue)
      });
    } catch (error) {
      console.error("Error voting:", error);
      toast({ title: "Error", description: "Could not register vote.", variant: "destructive" });
    }
  };
  
  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!db) return;
    setIsSubmitting(true);
    try {
      const user = await getAuthenticatedUser() as User;
      if (!user) {
        throw new Error("User not authenticated");
      }

      await addDoc(collection(db, "communityFares"), {
        ...values,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        upvotes: 0,
        downvotes: 0,
        score: 0,
      });

      toast({
        title: "Success!",
        description: "Your fare has been submitted to the community.",
      });
      form.reset();
    } catch (error) {
      console.error("Error adding document: ", error);
      toast({
        title: "Submission Error",
        description: "Could not submit your fare. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <Card className="bg-gray-800 border-purple-500/30">
        <CardHeader>
          <CardTitle className='text-xl'>Submit a New Fare</CardTitle>
          <CardDescription>Help the community by adding a fare you've paid.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={form.control} name="from" render={({ field }) => (
                  <FormItem><FormLabel>Origin</FormLabel><FormControl><Input placeholder="e.g., Downtown" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="to" render={({ field }) => (
                  <FormItem><FormLabel>Destination</FormLabel><FormControl><Input placeholder="e.g., Airport (JFK)" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <FormField control={form.control} name="fare" render={({ field }) => (
                  <FormItem><FormLabel>Fare Price ($)</FormLabel><FormControl><Input type="number" step="0.01" placeholder="e.g., 52.00" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="notes" render={({ field }) => (
                  <FormItem><FormLabel>Optional Notes (Rank Name)</FormLabel><FormControl><Input placeholder="e.g., Late night surcharge" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              <Button type="submit" disabled={isSubmitting} className="bg-green-600 hover:bg-green-700">
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                Submit Fare
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
      
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
            <h3 className="text-xl font-semibold text-purple-400">Community Fare List</h3>
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search fares..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
        </div>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[40%]">Route</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="text-right">Est. Fare</TableHead>
                <TableHead className="text-center">Votes</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className="text-center"><Loader2 className="mx-auto my-4 h-6 w-6 animate-spin" /></TableCell></TableRow>
              ) : filteredFares.length === 0 ? (
                 <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground h-24">
                      {searchTerm ? "No fares match your search." : "No community fares submitted yet. Be the first!"}
                    </TableCell>
                  </TableRow>
              ) : (
                filteredFares.map((fare) => {
                  const score = fare.score || 0;
                  return (
                    <TableRow key={fare.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <span>{fare.from}</span>
                          <ArrowRight className="h-4 w-4 text-purple-400" />
                          <span>{fare.to}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{fare.notes || '–'}</TableCell>
                      <TableCell className="text-right font-mono text-green-400">${Number(fare.fare || 0).toFixed(2)}</TableCell>
                      <TableCell className={cn("text-center font-bold", score > 0 && "text-green-400", score < 0 && "text-red-400")}>
                        {score}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className='flex gap-1 justify-end'>
                          <Button variant="ghost" size="icon" className='w-8 h-8' onClick={() => handleVote(fare.id, 'up')}>
                            <ThumbsUp className="h-4 w-4 text-green-400" />
                          </Button>
                          <Button variant="ghost" size="icon" className='w-8 h-8' onClick={() => handleVote(fare.id, 'down')}>
                            <ThumbsDown className="h-4 w-4 text-red-400" />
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
      </div>
    </div>
  );
};

export default CommunityFares;
