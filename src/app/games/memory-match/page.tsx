
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import MemoryMatch from "@/components/MemoryMatch";
import { Button } from '@/components/ui/button';
import { ArrowLeft, BrainCircuit } from "lucide-react";

export default function MemoryMatchPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow p-4 md:p-8 flex flex-col items-center">
        <div className="w-full max-w-5xl">
          <Button asChild variant="ghost" className="mb-4 -ml-4">
            <Link href="/games">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Games
            </Link>
          </Button>
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-primary flex items-center"><BrainCircuit className="w-6 h-6 mr-2" />AI Memory Match</CardTitle>
              <CardDescription>Select a theme and grid size, then match the AI-generated pairs!</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-center p-2 md:p-6">
                <MemoryMatch />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
