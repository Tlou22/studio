
'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Header from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from '@/components/ui/button';
import { db } from '@/lib/firebase';
import { collection, getDocs, query } from 'firebase/firestore';
import { Loader2, Search, ArrowLeft, MessageCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

// A simple function to create a URL-friendly slug from a rank name
function createRankId(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

export default function CommunityChatLobbyPage() {
  const [ranks, setRanks] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchRanks = async () => {
      if (!db) {
        setError("Firebase is not configured. The chat feature is unavailable.");
        setIsLoading(false);
        return;
      }
      try {
        const q = query(collection(db, "communityFares"));
        const querySnapshot = await getDocs(q);
        const rankSet = new Set<string>();
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          // Use 'notes' as the canonical name if available, otherwise use 'from'
          const rankName = data.notes || data.from;
          if (rankName && typeof rankName === 'string') {
            rankSet.add(rankName.trim());
          }
        });
        setRanks(Array.from(rankSet).sort());
      } catch (err) {
        console.error("Error fetching ranks:", err);
        setError("Could not load the list of taxi ranks. Please try again later.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchRanks();
  }, []);

  const filteredRanks = useMemo(() => {
    return ranks.filter(rank => rank.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [ranks, searchTerm]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow p-4 md:p-8">
        <div className="max-w-3xl mx-auto">
           <Button asChild variant="ghost" className="mb-4 -ml-4">
            <Link href="/">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Link>
          </Button>
          <Card>
            <CardHeader>
              <CardTitle>Community Chat Lobby</CardTitle>
              <CardDescription>Select a taxi rank to join the conversation.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search for a rank..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {isLoading && (
                <div className="flex justify-center items-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              )}

              {error && (
                <Alert variant="destructive">
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {!isLoading && !error && (
                <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-2">
                  {filteredRanks.length > 0 ? (
                    filteredRanks.map(rank => (
                      <Link
                        href={`/community-chat/${createRankId(rank)}`}
                        key={rank}
                        className="block"
                      >
                        <Card className="hover:bg-accent hover:border-primary/50 transition-colors">
                            <CardContent className="p-4 flex items-center justify-between">
                                <p className="font-semibold">{rank}</p>
                                <MessageCircle className="h-5 w-5 text-muted-foreground"/>
                            </CardContent>
                        </Card>
                      </Link>
                    ))
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>No ranks found.</p>
                    </div>
                  )}
                </div>
              )}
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
