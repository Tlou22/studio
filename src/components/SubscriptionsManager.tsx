
"use client";

import { useState, useEffect } from 'react';
import { getFirebaseServices } from '@/lib/firebase';
import { collection, query, where, onSnapshot, doc, deleteDoc } from "firebase/firestore";
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertTriangle, BellOff, Trash2, ArrowRight } from "lucide-react";

interface Subscription {
  id: string;
  from: string;
  to: string;
  userId: string;
}

const { db } = getFirebaseServices();

const SubscriptionsManager = () => {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  const currentUserId = user?.uid;
  const { toast } = useToast();

  useEffect(() => {
    if (!db || !currentUserId) {
        setIsLoading(false);
        return;
    }

    const q = query(collection(db, "subscriptions"), where("userId", "==", currentUserId));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const subsData: Subscription[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        subsData.push({
          id: doc.id,
          from: data.from || 'Unknown Origin',
          to: data.to || 'Unknown Destination',
          userId: data.userId,
        });
      });
      // Sort to show newest first, assuming createdAt exists
      if (subsData.length > 0 && querySnapshot.docs[0].data().createdAt) {
        subsData.sort((a, b) => {
            const aDoc = querySnapshot.docs.find(d => d.id === a.id)?.data();
            const bDoc = querySnapshot.docs.find(d => d.id === b.id)?.data();
            return (bDoc?.createdAt?.toMillis() || 0) - (aDoc?.createdAt?.toMillis() || 0);
        });
      }
      setSubscriptions(subsData);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching subscriptions: ", error);
      toast({
        title: "Error",
        description: "Could not fetch your subscriptions.",
        variant: "destructive",
      });
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [currentUserId, toast]);

  const handleUnsubscribe = async (subscription: Subscription) => {
    if (!db) {
        toast({ title: "Feature Unavailable", description: "Unsubscribing is disabled.", variant: "destructive" });
        return;
    }
    try {
        await deleteDoc(doc(db, "subscriptions", subscription.id));
        toast({
            title: "Unsubscribed",
            description: `You will no longer receive alerts for ${subscription.from} to ${subscription.to}.`,
        });
    } catch (error) {
        console.error("Error unsubscribing:", error);
        toast({ title: "Error", description: "Could not unsubscribe from the route.", variant: "destructive" });
    }
  };

  if (!db) {
    return (
        <Alert variant="destructive" className="mb-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Firebase Not Configured</AlertTitle>
          <AlertDescription>
            This feature is disabled. Please configure Firebase.
          </AlertDescription>
        </Alert>
    );
  }

  if (isLoading) {
    return <div className="flex justify-center items-center h-40"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }
  
  if (!currentUserId) {
    return (
      <div className="text-center text-muted-foreground py-10">
        <AlertTriangle className="mx-auto h-12 w-12" />
        <h3 className="mt-4 text-lg font-medium">Please Sign In</h3>
        <p className="mt-1 text-sm">You need to be signed in to manage your subscriptions.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {subscriptions.length === 0 ? (
        <div className="text-center text-muted-foreground py-10">
          <BellOff className="mx-auto h-12 w-12" />
          <h3 className="mt-4 text-lg font-medium">No Subscriptions Yet</h3>
          <p className="mt-1 text-sm">You can subscribe to routes from the Community Fares page.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {subscriptions.map(sub => (
            <li key={sub.id} className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-2 font-semibold capitalize">
                    <span>{sub.from}</span>
                    <ArrowRight className="h-4 w-4 text-primary" />
                    <span>{sub.to}</span>
                </div>
                <Button variant="destructive" size="sm" onClick={() => handleUnsubscribe(sub)}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Unsubscribe
                </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default SubscriptionsManager;
