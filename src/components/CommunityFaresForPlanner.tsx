
'use client';

import { useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, query, onSnapshot } from "firebase/firestore";

interface CommunityFaresForPlannerProps {
  setDestinations: (destinations: string[]) => void;
  setAllFares: (fares: any[]) => void;
}

// This is a headless component. It fetches fare data and passes it up to the page
// so that other components (like the planner) can use it without duplicate reads.
const CommunityFaresForPlanner = ({ setDestinations, setAllFares }: CommunityFaresForPlannerProps) => {

  useEffect(() => {
    if (!db) {
        return;
    }
    const q = query(collection(db, "communityFares"));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const allFaresData: any[] = [];
      const destinationSet = new Set<string>();

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        allFaresData.push({ id: doc.id, ...data });
        if (data.to && data.to !== 'N/A' && data.fare > 0) {
            destinationSet.add(data.to);
        }
      });
      
      setAllFares(allFaresData);
      setDestinations(Array.from(destinationSet).sort());

    }, (error) => {
      console.error("Error fetching community fares for planner: ", error);
    });

    return () => unsubscribe();
  }, [setDestinations, setAllFares]);

  return null; // This component does not render anything
};

export default CommunityFaresForPlanner;
