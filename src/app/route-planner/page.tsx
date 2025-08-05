
'use client';

import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import MultiHopRoutePlanner from "@/components/MultiHopRoutePlanner";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Route } from "lucide-react";
import { useState } from 'react';
import CommunityFaresForPlanner from '@/components/CommunityFaresForPlanner';

export default function RoutePlannerPage() {
  const [destinations, setDestinations] = useState<string[]>([]);
  const [allFares, setAllFares] = useState<any[]>([]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow p-4 md:p-8">
        {/* This component will fetch fares and pass destinations up */}
        <CommunityFaresForPlanner setDestinations={setDestinations} setAllFares={setAllFares} />

        <div className="max-w-5xl mx-auto">
          <Button asChild variant="ghost" className="mb-4 -ml-4">
            <Link href="/">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Link>
          </Button>
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-primary flex items-center"><Route className="w-6 h-6 mr-2" />Route Planner</CardTitle>
              <CardDescription>Select your destination, and the app will generate a step-by-step taxi route for you.</CardDescription>
            </CardHeader>
            <CardContent>
              <MultiHopRoutePlanner availableDestinations={destinations} allFares={allFares} />
            </CardContent>
          </Card>
        </div>
      </main>
      <div className="flex-shrink-0 w-full h-[50px] bg-muted flex items-center justify-center text-muted-foreground text-sm border-t">
          Ad Banner
      </div>
    </div>
  );
}
