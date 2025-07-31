
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import MinibusMaze from "@/components/MinibusMaze";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Ghost } from "lucide-react";

export default function MinibusMazePage() {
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
              <CardTitle className="text-primary flex items-center"><Ghost className="w-6 h-6 mr-2" />Minibus Maze</CardTitle>
              <CardDescription>Navigate the maze, pick up all the passengers, and avoid the monsters!</CardDescription>
            </CardHeader>
            <CardContent>
              <MinibusMaze />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
