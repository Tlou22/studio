
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import CommunityChat from "@/components/CommunityChat";
import { Button } from '@/components/ui/button';
import { ArrowLeft, MessagesSquare } from "lucide-react";
import { Suspense } from 'react';

function CommunityChatPageContent() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow p-4 md:p-8">
        <div className="max-w-5xl mx-auto">
          <Button asChild variant="ghost" className="mb-4 -ml-4">
            <Link href="/">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Link>
          </Button>
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-primary flex items-center"><MessagesSquare className="w-6 h-6 mr-2" />Community Chat</CardTitle>
              <CardDescription>Join the conversation about taxi ranks and routes. All users are anonymous.</CardDescription>
            </CardHeader>
            <CardContent>
                <CommunityChat />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}


export default function CommunityChatPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <CommunityChatPageContent />
        </Suspense>
    )
}
