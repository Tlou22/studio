
'use client';

import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import CommunityChat from "@/components/CommunityChat";
import { Button } from '@/components/ui/button';
import { ArrowLeft, MessagesSquare, Search, Loader2, Home } from "lucide-react";
import { Suspense, useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { db } from '@/lib/firebase';
import { collection, query, getDocs } from 'firebase/firestore';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle as UIAlertTitle } from '@/components/ui/alert';

interface Rank {
    id: string;
    name: string;
}

const CommunityChatLobby = () => {
    const [ranks, setRanks] = useState<Rank[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchRanks = async () => {
            if (!db) {
                setError("This feature is unavailable. Please configure Firebase.");
                setIsLoading(false);
                return;
            }
            setIsLoading(true);
            try {
                const q = query(collection(db, "communityFares"));
                const querySnapshot = await getDocs(q);
                const rankSet = new Map<string, Rank>();
                querySnapshot.forEach((doc) => {
                    const data = doc.data();
                    const rankName = (data.notes || data.from || 'Unknown Rank').trim();
                    if (rankName && !rankSet.has(rankName.toLowerCase())) {
                       rankSet.set(rankName.toLowerCase(), { id: rankName, name: rankName });
                    }
                });
                setRanks(Array.from(rankSet.values()).sort((a, b) => a.name.localeCompare(b.name)));
            } catch (error) {
                console.error("Error fetching ranks:", error);
                setError("Could not load the list of ranks. The database may be configured to require sign-in to view this content.");
            } finally {
                setIsLoading(false);
            }
        };
        fetchRanks();
    }, []);

    const filteredRanks = useMemo(() => {
        return ranks.filter(rank => rank.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [ranks, searchTerm]);

    return (
        <div className="max-w-5xl mx-auto">
            <Button asChild variant="ghost" className="mb-4 -ml-4">
                <Link href="/">
                    <Home className="w-4 h-4 mr-2" />
                    Back to Home
                </Link>
            </Button>
            <Card className="bg-card">
                <CardHeader>
                    <CardTitle className="text-primary flex items-center"><MessagesSquare className="w-6 h-6 mr-2" />Community Chat Lobby</CardTitle>
                    <CardDescription>Select a taxi rank to join the conversation.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {error && (
                        <Alert variant="destructive">
                            <UIAlertTitle>Error</UIAlertTitle>
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                            placeholder="Search for a rank..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                    <ScrollArea className="h-96 border rounded-lg">
                        {isLoading ? (
                            <div className="flex justify-center items-center h-full">
                                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                            </div>
                        ) : (
                            <div className="p-2 space-y-1">
                                {filteredRanks.length > 0 ? filteredRanks.map(rank => (
                                    <Link key={rank.id} href={`/community-chat?rankId=${encodeURIComponent(rank.id)}`} legacyBehavior>
                                        <a className="block">
                                            <Button variant="ghost" className="w-full justify-start h-auto py-3">
                                                {rank.name}
                                            </Button>
                                        </a>
                                    </Link>
                                )) : (
                                    <p className="text-center text-muted-foreground p-8">No ranks found.</p>
                                )}
                            </div>
                        )}
                    </ScrollArea>
                </CardContent>
            </Card>
        </div>
    );
};

function CommunityChatPageContent() {
  const searchParams = useSearchParams();
  const rankId = searchParams.get('rankId');
  const rankName = rankId ? decodeURIComponent(rankId) : '';

  if (!rankId) {
      return <CommunityChatLobby />;
  }

  return (
    <div className="max-w-5xl mx-auto">
      <Button asChild variant="ghost" className="mb-4 -ml-4">
        <Link href="/community-chat">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Lobby
        </Link>
      </Button>
      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="text-primary flex items-center"><MessagesSquare className="w-6 h-6 mr-2" />{rankName}</CardTitle>
          <CardDescription>Join the conversation. All users are anonymous.</CardDescription>
        </CardHeader>
        <CardContent>
            <CommunityChat />
        </CardContent>
      </Card>
    </div>
  );
}


export default function CommunityChatPage() {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <Header />
        <main className="flex-grow p-4 md:p-8">
            <Suspense fallback={<div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>}>
                <CommunityChatPageContent />
            </Suspense>
        </main>
      </div>
    )
}

    