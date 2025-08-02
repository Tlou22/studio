
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import Boggle from "@/components/Boggle";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Type } from "lucide-react";

export default function BogglePage() {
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
              <CardTitle className="text-primary flex items-center">
                  <Type className="w-6 h-6 mr-2" />
                  Boggle
              </CardTitle>
              <CardDescription>Find as many words as you can before the time runs out! Words are validated by AI.</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-center p-2 md:p-6">
                <Boggle />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
