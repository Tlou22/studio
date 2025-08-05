
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import TicTacToe from "@/components/TicTacToe";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Gamepad2 } from "lucide-react";

export default function TicTacToePage() {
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
              <CardTitle className="text-primary flex items-center"><Gamepad2 className="w-6 h-6 mr-2" />Tic-Tac-Toe</CardTitle>
              <CardDescription>Play the classic game of Tic-Tac-Toe against the CPU.</CardDescription>
            </CardHeader>
            <CardContent>
              <TicTacToe />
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
