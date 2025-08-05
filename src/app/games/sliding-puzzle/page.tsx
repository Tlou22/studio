
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import SlidingPuzzle from "@/components/SlidingPuzzle";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Puzzle } from "lucide-react";

export default function SlidingPuzzlePage() {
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
              <CardTitle className="text-primary flex items-center"><Puzzle className="w-6 h-6 mr-2" />Sliding Puzzle</CardTitle>
              <CardDescription>Slide the tiles to solve the puzzle. Can you do it?</CardDescription>
            </CardHeader>
            <CardContent>
              <SlidingPuzzle />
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
