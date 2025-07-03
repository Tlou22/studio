import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import Scrabble from "@/components/Scrabble";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Pilcrow } from "lucide-react";

export default function ScrabblePage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow p-4 md:p-8">
        <div className="max-w-5xl mx-auto">
          <Button asChild variant="ghost" className="mb-4 -ml-4">
            <Link href="/games">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Games
            </Link>
          </Button>
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-primary flex items-center"><Pilcrow className="w-6 h-6 mr-2" />Scrabble</CardTitle>
              <CardDescription>This game is currently under construction. Check back soon!</CardDescription>
            </CardHeader>
            <CardContent>
              <Scrabble />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
