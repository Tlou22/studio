
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import MonkeyWarrior from "@/components/MonkeyWarrior";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Mountain } from "lucide-react";

export default function MonkeyWarriorPage() {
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
          <Card className="bg-card overflow-hidden">
            <CardHeader>
              <CardTitle className="text-primary flex items-center">
                  <Mountain className="w-6 h-6 mr-2" />
                  Monkey Warrior
              </CardTitle>
              <CardDescription>A young warrior's journey to the Sacred Mountain.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                <MonkeyWarrior />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
