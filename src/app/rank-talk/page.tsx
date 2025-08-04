
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import RankTalk from "@/components/RankTalk";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Users } from "lucide-react";

export default function RankTalkPage() {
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
              <CardTitle className="text-primary flex items-center"><Users className="w-6 h-6 mr-2" />Rank Talk</CardTitle>
              <CardDescription>Chat with other commuters at your favorite taxi ranks.</CardDescription>
            </CardHeader>
            <CardContent>
              <RankTalk />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
