import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Gamepad2, Pilcrow, Puzzle } from "lucide-react";
import { cn } from '@/lib/utils';


const MancalaIcon = () => (
    <svg width="40" height="40" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-primary">
        <circle cx="30" cy="50" r="20" stroke="currentColor" strokeWidth="5"/>
        <circle cx="1" cy="1" r="5" transform="translate(20 40)" fill="currentColor"/>
        <circle cx="1" cy="1" r="5" transform="translate(30 40)" fill="currentColor"/>
        <circle cx="1" cy="1" r="5" transform="translate(25 50)" fill="currentColor"/>
        <circle cx="70" cy="50" r="20" stroke="currentColor" strokeWidth="5"/>
        <circle cx="1" cy="1" r="5" transform="translate(60 40)" fill="currentColor"/>
        <circle cx="1" cy="1" r="5" transform="translate(70 40)" fill="currentColor"/>
        <circle cx="1" cy="1" r="5" transform="translate(65 50)" fill="currentColor"/>
    </svg>
);


export default function GamesPage() {
    const games = [
        {
            href: "/games/tic-tac-toe",
            title: "Tic-Tac-Toe",
            description: "The classic game of Xs and Os. Play against a friend.",
            icon: <Gamepad2 className="w-10 h-10 text-primary" />
        },
        {
            href: "/games/mancala",
            title: "Mancala",
            description: "A classic strategy game of sowing and capturing stones.",
            icon: <MancalaIcon />
        },
        {
            href: "/games/sliding-puzzle",
            title: "Sliding Puzzle",
            description: "Slide tiles to solve a numbered or image-based puzzle.",
            icon: <Puzzle className="w-10 h-10 text-primary" />
        },
        {
            href: "/games/scrabble",
            title: "Scrabble",
            description: "A word game in which players score points by placing tiles. (Coming Soon)",
            icon: <Pilcrow className="w-10 h-10 text-primary" />,
            disabled: true,
        }
    ];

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
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-foreground">Game Center</h2>
            <p className="text-muted-foreground">Take a break and play a game.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {games.map((game) => (
              <Link href={!game.disabled ? game.href : '#'} key={game.title} className={cn("group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background", game.disabled && "pointer-events-none")}>
                <Card className={cn("bg-card h-full border-2 border-transparent transition-all duration-300 transform", !game.disabled && "hover:border-primary/80 dark:border-primary/50 dark:hover:border-primary/80 hover:bg-card/90 hover:-translate-y-1", game.disabled && "opacity-50 bg-muted")}>
                  <CardHeader>
                    <div className="flex items-center gap-4">
                      {game.icon}
                      <div className="flex-1">
                        <CardTitle className="text-primary">{game.title}</CardTitle>
                        <CardDescription className="mt-1">{game.description}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
