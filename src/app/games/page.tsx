
'use client';

import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Gamepad2, Puzzle, BrainCircuit } from "lucide-react";
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';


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

const DotsAndBoxesIcon = () => (
    <svg width="40" height="40" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-primary">
        <circle cx="25" cy="25" r="10" fill="currentColor"/>
        <circle cx="75" cy="25" r="10" fill="currentColor"/>
        <circle cx="25" cy="75" r="10" fill="currentColor"/>
        <circle cx="75" cy="75" r="10" fill="currentColor"/>
        <rect x="25" y="18" width="50" height="14" rx="7" fill="currentColor" fillOpacity="0.5"/>
        <rect x="18" y="25" width="14" height="50" rx="7" fill="currentColor" fillOpacity="0.5"/>
    </svg>
);


export default function GamesPage() {
    const games = [
        {
            href: "/games/tic-tac-toe",
            title: "Tic-Tac-Toe",
            description: "The classic game of Xs and Os. Play against a friend.",
            icon: <Gamepad2 className="w-8 h-8 text-primary" />,
            color: 'purple',
        },
        {
            href: "/games/mancala",
            title: "Mancala",
            description: "A classic strategy game of sowing and capturing stones.",
            icon: <MancalaIcon />,
            color: 'green',
        },
        {
            href: "/games/sliding-puzzle",
            title: "Sliding Puzzle",
            description: "Slide tiles to solve a numbered or image-based puzzle.",
            icon: <Puzzle className="w-8 h-8 text-primary" />,
            color: 'purple',
        },
         {
            href: "/games/memory-match",
            title: "AI Memory Match",
            description: "Test your memory with AI-generated card images.",
            icon: <BrainCircuit className="w-8 h-8 text-accent-green" />,
            color: 'green',
        },
        {
            href: "/games/dots-and-boxes",
            title: "Dots and Boxes",
            description: "A strategic game of claiming territory. Play against an AI.",
            icon: <DotsAndBoxesIcon />,
            color: 'purple',
        },
    ];
    
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 },
    hover: { scale: 1.03, transition: { type: 'spring', stiffness: 300 } },
  };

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
          <motion.div 
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
           >
            {games.map((game) => (
                <motion.div
                    key={game.title}
                    variants={itemVariants}
                    whileHover="hover"
                    className="h-full"
                >
                  <Link href={game.href} className="group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background h-full block">
                    <Card className={cn(
                        "h-full border-2 transition-all duration-300 flex flex-col justify-between",
                        game.color === 'purple' ? "bg-primary/10 border-primary/30 hover:border-primary/60" : "bg-accent-green/10 border-accent-green/30 hover:border-accent-green/60"
                      )}>
                      <CardHeader className="flex-grow">
                        <div className="flex items-start gap-4">
                            <div className={cn(
                                "w-12 h-12 rounded-full flex items-center justify-center shrink-0",
                                game.color === 'purple' ? "bg-primary/20 text-primary" : "bg-accent-green/20 text-accent-green"
                            )}>
                                {game.icon}
                            </div>
                            <div className="flex-1">
                                <CardTitle className="text-foreground">{game.title}</CardTitle>
                                <CardDescription className="mt-1">{game.description}</CardDescription>
                            </div>
                        </div>
                      </CardHeader>
                    </Card>
                  </Link>
                </motion.div>
            ))}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
