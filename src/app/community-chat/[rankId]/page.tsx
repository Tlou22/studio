
'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import { Button } from '@/components/ui/button';
import { ArrowLeft, MessagesSquare } from "lucide-react";
import RankTalk from '@/components/RankTalk';
import { useParams } from 'next/navigation';

// A simple function to convert a slug back to a readable title
function rankIdToTitle(slug: string) {  
  return slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function RankTalkPageInner({ rankId }: { rankId: string }) {
  const rankName = rankIdToTitle(decodeURIComponent(rankId));

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow flex flex-col p-4 md:p-8">
        <div className="max-w-3xl mx-auto flex-grow w-full flex flex-col">
            <Button asChild variant="ghost" className="mb-4 -ml-4 flex-shrink-0">
            <Link href="/community-chat">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Rank List
            </Link>
            </Button>
            <Card className="flex-grow flex flex-col">
                <CardHeader>
                    <CardTitle className="text-primary flex items-center">
                        <MessagesSquare className="w-6 h-6 mr-2" />
                        {rankName}
                    </CardTitle>
                    <CardDescription>
                        Live chat for the {rankName}. Share updates, ask questions, or just say hi.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex-grow flex flex-col h-full overflow-hidden min-h-0">
                  <RankTalk rankId={decodeURIComponent(rankId)} />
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

export default function RankTalkPage() {
  const params = useParams();
  const rankId = Array.isArray(params.rankId) ? params.rankId[0] : params.rankId;

  // Use Suspense to handle the case where params might not be immediately available.
  return (
    <Suspense fallback={<div>Loading...</div>}>
      {rankId ? <RankTalkPageInner rankId={rankId} /> : <div>Loading rank...</div>}
    </Suspense>
  )
}
