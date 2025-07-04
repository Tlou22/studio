import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import Mancala from "@/components/Mancala";
import { Button } from '@/components/ui/button';
import { ArrowLeft } from "lucide-react";

// Custom Icon for Mancala Title
const MancalaTitleIcon = () => (
    <svg width="24" height="24" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-primary mr-2">
        <circle cx="30" cy="50" r="20" stroke="currentColor" strokeWidth="8"/>
        <circle cx="70"cy="50" r="20" stroke="currentColor" strokeWidth="8"/>
    </svg>
);


export default function MancalaPage() {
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
              <CardTitle className="text-primary flex items-center"><MancalaTitleIcon />Mancala</CardTitle>
              <CardDescription>Sow your seeds and capture your opponent's to win this ancient game of strategy.</CardDescription>
            </CardHeader>
            <CardContent>
              <Mancala />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
