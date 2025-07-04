"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { db, getAuthenticatedUser } from '@/lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, limit } from "firebase/firestore";
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Award, Gamepad2, Loader2, RotateCw } from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';

// --- Game Constants ---
const GAME_WIDTH = 600;
const GAME_HEIGHT = 200;
const PLAYER_WIDTH = 50;
const PLAYER_HEIGHT = 30;
const JUMP_VELOCITY = -7;
const GRAVITY = 0.35;
const INITIAL_GAME_SPEED = 3.5;
const GAME_SPEED_INCREMENT = 0.001;

// --- Interfaces ---
interface Score {
  id?: string;
  name: string;
  score: number;
}
interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'cone' | 'drone';
}

// --- SVG Components ---
const Taxi = () => (
  <svg width={PLAYER_WIDTH} height={PLAYER_HEIGHT} viewBox="0 0 50 30" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 5H45C47.7614 5 50 7.23858 50 10V22C50 24.7614 47.7614 27 45 27H5C2.23858 27 0 24.7614 0 22V10C0 7.23858 2.23858 5 5 5Z" fill="#FFD700"/>
    <rect x="5" y="9" width="40" height="10" fill="#222" stroke="white" strokeWidth="1"/>
    <circle cx="10" cy="25" r="4" fill="#111"/>
    <circle cx="40" cy="25" r="4" fill="#111"/>
  </svg>
);
const Cone = () => (
    <svg width="20" height="30" viewBox="0 0 20 30" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M2 30H18L10 0L2 30Z" fill="#FF4500"/>
        <rect y="28" width="20" height="2" fill="#A0522D"/>
    </svg>
);
const Drone = () => (
    <svg width="40" height="20" viewBox="0 0 40 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="10" y="5" width="20" height="10" rx="5" fill="#555"/>
        <path d="M5 2L10 7" stroke="#333" strokeWidth="2"/>
        <path d="M5 18L10 13" stroke="#333" strokeWidth="2"/>
        <path d="M35 2L30 7" stroke="#333" strokeWidth="2"/>
        <path d="M35 18L30 13" stroke="#333" strokeWidth="2"/>
    </svg>
);

// --- Main Game Component ---
const MinibusJumper = () => {
    const { toast } = useToast();
    // Game State
    const [gameState, setGameState] = useState<'waiting' | 'running' | 'gameOver'>('waiting');
    const [score, setScore] = useState(0);
    const [highScore, setHighScore] = useState(0);
    const [obstacles, setObstacles] = useState<Obstacle[]>([]);
    const [gameSpeed, setGameSpeed] = useState(INITIAL_GAME_SPEED);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [playerName, setPlayerName] = useState('');
    
    // Player State
    const [playerY, setPlayerY] = useState(GAME_HEIGHT - PLAYER_HEIGHT);
    const [playerVelocity, setPlayerVelocity] = useState(0);
    
    // Leaderboard State
    const [leaderboard, setLeaderboard] = useState<Score[]>([]);
    const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(true);

    // Refs
    const gameLoopRef = useRef<number>();
    const gameAreaRef = useRef<HTMLDivElement>(null);
    const lastObstacleTime = useRef(0);

    // Load high score from local storage
    useEffect(() => {
        const storedHighScore = localStorage.getItem('taxiRushHighScore');
        if (storedHighScore) {
            setHighScore(parseInt(storedHighScore, 10));
        }
    }, []);

    // Fetch leaderboard
    useEffect(() => {
        if (!db) {
          setIsLoadingLeaderboard(false);
          return;
        }
        const q = query(collection(db, "taxiRushScores"), orderBy("score", "desc"), limit(5));
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const scoresData: Score[] = [];
            querySnapshot.forEach((doc) => {
                scoresData.push({ id: doc.id, ...doc.data() } as Score);
            });
            setLeaderboard(scoresData);
            setIsLoadingLeaderboard(false);
        }, (error) => {
            console.error("Error fetching leaderboard: ", error);
            setIsLoadingLeaderboard(false);
        });

        return () => unsubscribe();
    }, []);

    const resetGame = useCallback(() => {
        setGameState('running');
        setScore(0);
        setObstacles([]);
        setPlayerY(GAME_HEIGHT - PLAYER_HEIGHT);
        setPlayerVelocity(0);
        setGameSpeed(INITIAL_GAME_SPEED);
        lastObstacleTime.current = 0;
    }, []);

    const handleJump = useCallback(() => {
        if (gameState === 'gameOver') {
            resetGame();
            return;
        }
        if (gameState === 'waiting') {
            resetGame();
        }
        if (playerY >= GAME_HEIGHT - PLAYER_HEIGHT - 5) { // Allow jump only when on/near ground
            setPlayerVelocity(JUMP_VELOCITY);
        }
    }, [gameState, playerY, resetGame]);

    // Game Loop
    useEffect(() => {
        const gameLoop = (timestamp: number) => {
            if (gameState !== 'running') return;

            // --- Player Physics ---
            setPlayerVelocity(v => v + GRAVITY);
            setPlayerY(y => Math.min(y + playerVelocity, GAME_HEIGHT - PLAYER_HEIGHT));

            // --- Obstacle Management ---
            const now = Date.now();
            if (now - lastObstacleTime.current > Math.max(800, 2000 - gameSpeed * 100)) {
                lastObstacleTime.current = now;
                const newObstacle: Obstacle = Math.random() > 0.3 ?
                    { x: GAME_WIDTH, y: GAME_HEIGHT - 30, width: 20, height: 30, type: 'cone' } :
                    { x: GAME_WIDTH, y: GAME_HEIGHT - 60, width: 40, height: 20, type: 'drone' };
                setObstacles(prev => [...prev, newObstacle]);
            }
            
            // --- Move Obstacles & Check Collision ---
            const playerRect = { x: 50, y: playerY, width: PLAYER_WIDTH, height: PLAYER_HEIGHT };
            
            setObstacles(prev => {
                const nextObstacles: Obstacle[] = [];
                for (const obs of prev) {
                    const nextX = obs.x - gameSpeed;
                    if (nextX + obs.width > 0) {
                        nextObstacles.push({ ...obs, x: nextX });
                        const obsRect = { x: obs.x, y: obs.y, width: obs.width, height: obs.height };
                        if (
                            playerRect.x < obsRect.x + obsRect.width &&
                            playerRect.x + playerRect.width > obsRect.x &&
                            playerRect.y < obsRect.y + obsRect.height &&
                            playerRect.y + playerRect.height > obsRect.y
                        ) {
                            setGameState('gameOver');
                        }
                    }
                }
                return nextObstacles;
            });

            // --- Update Score & Speed ---
            setScore(s => s + 1);
            setGameSpeed(s => s + GAME_SPEED_INCREMENT);

            gameLoopRef.current = requestAnimationFrame(gameLoop);
        };

        if (gameState === 'running') {
            gameLoopRef.current = requestAnimationFrame(gameLoop);
        } else if (gameState === 'gameOver') {
            if (score > highScore) {
                setHighScore(score);
                localStorage.setItem('taxiRushHighScore', score.toString());
            }
        }

        return () => {
            if (gameLoopRef.current) {
                cancelAnimationFrame(gameLoopRef.current);
            }
        };
    }, [gameState, playerVelocity, gameSpeed, score, highScore]);

    // Controls
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.code === 'Space' || e.code === 'ArrowUp') {
                e.preventDefault();
                handleJump();
            }
        };
        const handleTouchStart = (e: TouchEvent) => {
            e.preventDefault();
            handleJump();
        }

        window.addEventListener('keydown', handleKeyDown);
        gameAreaRef.current?.addEventListener('touchstart', handleTouchStart, { passive: false });
        
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            gameAreaRef.current?.removeEventListener('touchstart', handleTouchStart);
        };
    }, [handleJump]);
    
    const handleSubmitScore = async () => {
        if (!playerName.trim()) {
            toast({ title: "Please enter your name.", variant: "destructive" });
            return;
        }
        if (!db) {
            toast({ title: "Leaderboard not available.", description: "Firebase is not configured.", variant: "destructive" });
            return;
        }
        setIsSubmitting(true);
        try {
            await getAuthenticatedUser(); // Ensure anonymous user exists
            await addDoc(collection(db, "taxiRushScores"), {
                name: playerName.trim(),
                score: score,
                createdAt: serverTimestamp(),
            });
            toast({ title: "Score Submitted!", description: "You're on the leaderboard!" });
            setPlayerName('');
            resetGame();
        } catch (error) {
            console.error("Error submitting score: ", error);
            toast({ title: "Submission Failed", description: "Could not submit score.", variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="flex flex-col md:flex-row gap-8 items-center">
            {/* Game Area */}
            <div className="w-full md:w-auto">
                <div 
                    ref={gameAreaRef}
                    className="relative bg-muted overflow-hidden border-2 border-primary rounded-lg" 
                    style={{ width: GAME_WIDTH, height: GAME_HEIGHT }}
                >
                    <Image data-ai-hint="city skyline pixel" src="https://placehold.co/1200x200.png" layout="fill" objectFit="cover" alt="City background" className="z-0 opacity-40"/>
                    <div className="absolute top-2 left-2 text-primary font-bold text-lg z-20">Score: {Math.floor(score / 10)}</div>
                    <div className="absolute top-2 right-2 text-primary font-bold text-lg z-20">High Score: {Math.floor(highScore / 10)}</div>

                    {/* Game Objects */}
                    <div style={{ position: 'absolute', bottom: GAME_HEIGHT - playerY - PLAYER_HEIGHT, left: 50, transition: 'bottom 0.05s linear' }}><Taxi /></div>
                    {obstacles.map((obs, i) => (
                        <div key={i} style={{ position: 'absolute', left: obs.x, top: obs.y }}>
                            {obs.type === 'cone' ? <Cone /> : <Drone />}
                        </div>
                    ))}

                    {/* Game State Overlays */}
                    {gameState === 'waiting' && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 z-10 cursor-pointer" onClick={handleJump}>
                            <h3 className="text-3xl font-bold text-white">Taxi Rush</h3>
                            <p className="text-white mt-2">Press Space or Tap to Start</p>
                        </div>
                    )}
                    
                    {gameState === 'gameOver' && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 z-10">
                            <h3 className="text-3xl font-bold text-white">Game Over</h3>
                            <p className="text-white mt-2">Your Score: {Math.floor(score / 10)}</p>
                            <Dialog>
                                <DialogContent onInteractOutside={(e) => e.preventDefault()} className="sm:max-w-[425px]">
                                    <DialogHeader>
                                        <DialogTitle>Submit to Leaderboard</DialogTitle>
                                        <DialogDescription>
                                            Enter your name to see if you made the top 5!
                                        </DialogDescription>
                                    </DialogHeader>
                                    <div className="grid gap-4 py-4">
                                        <div className="grid grid-cols-4 items-center gap-4">
                                            <Label htmlFor="name" className="text-right">Name</Label>
                                            <Input id="name" value={playerName} onChange={e => setPlayerName(e.target.value)} className="col-span-3" />
                                        </div>
                                    </div>
                                    <DialogFooter>
                                        <Button variant="outline" onClick={resetGame}>Play Again</Button>
                                        <Button onClick={handleSubmitScore} disabled={isSubmitting}>
                                            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                            Submit Score
                                        </Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                        </div>
                    )}
                </div>
            </div>
            
             {/* Leaderboard */}
            <div className="w-full md:w-64">
                <h3 className="text-xl font-bold text-primary mb-2 flex items-center"><Award className="mr-2"/>Leaderboard</h3>
                <div className="border rounded-lg">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Rank</TableHead>
                                <TableHead>Name</TableHead>
                                <TableHead className="text-right">Score</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoadingLeaderboard ? (
                                <TableRow><TableCell colSpan={3} className="text-center"><Loader2 className="h-5 w-5 animate-spin mx-auto"/></TableCell></TableRow>
                            ) : leaderboard.length > 0 ? (
                                leaderboard.map((s, i) => (
                                    <TableRow key={s.id}>
                                        <TableCell className="font-medium">{i + 1}</TableCell>
                                        <TableCell>{s.name}</TableCell>
                                        <TableCell className="text-right">{Math.floor(s.score / 10)}</TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">No scores yet!</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Force open Dialog on game over */}
            {gameState === 'gameOver' && <div className="fixed inset-0 z-20" data-dialog-backdrop>
              <Dialog open={true}>
                <DialogContent onPointerDownOutside={(e) => e.preventDefault()} className="sm:max-w-[425px]">
                  <DialogHeader>
                      <DialogTitle>High Score!</DialogTitle>
                      <DialogDescription>
                          Enter your name to submit to the global leaderboard.
                      </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                      <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="name" className="text-right">Name</Label>
                          <Input id="name" value={playerName} onChange={e => setPlayerName(e.target.value)} className="col-span-3" />
                      </div>
                  </div>
                  <DialogFooter>
                      <Button variant="outline" onClick={resetGame}>Don't Submit & Play Again</Button>
                      <Button onClick={handleSubmitScore} disabled={isSubmitting}>
                          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Submit Score
                      </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>}
        </div>
    );
};

export default MinibusJumper;
