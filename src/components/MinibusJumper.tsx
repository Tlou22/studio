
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
import { Award, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

// --- Game Constants ---
const GAME_WIDTH = 1200;
const GAME_HEIGHT = 600;
const PLAYER_WIDTH = 60;
const PLAYER_HEIGHT = 36;
const JUMP_VELOCITY = -13;
const GRAVITY = 0.6;
const INITIAL_GAME_SPEED = 4;
const GAME_SPEED_INCREMENT = 0.0015;
const PLAYER_X_POSITION = 50;

// --- Interfaces ---
interface Score {
  id?: string;
  name: string;
  score: number;
  ownerId?: string;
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
  <svg width={PLAYER_WIDTH} height={PLAYER_HEIGHT} viewBox="0 0 60 36" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 6H54C57.3137 6 60 8.68629 60 12V28C60 31.3137 57.3137 34 54 34H6C2.68629 34 0 31.3137 0 28V12C0 8.68629 2.68629 6 6 6Z" fill="#FFD700"/>
      <rect x="5" y="10" width="50" height="14" fill="#222" stroke="white" strokeWidth="1"/>
      <circle cx="12" cy="31" r="5" fill="#111" stroke="white" strokeWidth="1"/>
      <circle cx="48" cy="31" r="5" fill="#111" stroke="white" strokeWidth="1"/>
      <path d="M2 10L6 2H12L8 10H2Z" fill="#FFA500" />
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
const Cityscape = () => (
    <svg width="1600" height="250" viewBox="0 0 1600 250" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-gray-700 dark:text-gray-800">
        {/* Far buildings, lighter color */}
        <g opacity="0.6">
            <path d="M0 250 V 150 H 80 V 120 H 150 V 250 Z" fill="currentColor" />
            <path d="M200 250 V 180 H 300 V 250 Z" fill="currentColor" />
            <path d="M350 250 V 100 H 420 V 250 Z" fill="currentColor" />
            <path d="M500 250 V 160 H 580 V 250 Z" fill="currentColor" />
            <path d="M800 250 V 140 H 900 V 250 Z" fill="currentColor" />
            <path d="M1000 250 V 170 H 1150 V 250 Z" fill="currentColor" />
            <path d="M1200 250 V 130 H 1300 V 250 Z" fill="currentColor" />
            <path d="M1400 250 V 180 H 1500 V 250 Z" fill="currentColor" />
        </g>
        {/* Near buildings, darker color */}
        <g opacity="0.9">
            <path d="M100 250 V 200 H 180 V 180 H 250 V 250 Z" fill="currentColor" />
            <path d="M300 250 V 220 H 380 V 250 Z" fill="currentColor" />
            <path d="M450 250 V 140 H 520 V 250 Z" fill="currentColor" />
            <path d="M600 250 V 210 H 750 V 250 Z" fill="currentColor" />
            <path d="M900 250 V 190 H 980 V 250 Z" fill="currentColor" />
            <path d="M1100 250 V 160 H 1180 V 150 H 1250 V 250 Z" fill="currentColor" />
            <path d="M1350 250 V 200 H 1450 V 250 Z" fill="currentColor" />
            <path d="M1500 250 V 120 H 1600 V 250 Z" fill="currentColor" />
        </g>
    </svg>
);

const CityBackground = ({ offsetX }: { offsetX: number }) => (
    <div className="absolute bottom-2 left-0 w-full h-[250px] z-0 overflow-hidden">
        <div className="absolute top-0 left-0 w-[3200px] h-full" style={{ transform: `translateX(${offsetX}px)` }}>
            <div className="absolute left-0"><Cityscape /></div>
            <div className="absolute left-[1600px]"><Cityscape /></div>
        </div>
    </div>
);


// --- Main Game Component ---
const MinibusJumper = () => {
    const { toast } = useToast();
    
    // Game State
    const [gameState, setGameState] = useState<'waiting' | 'running' | 'gameOver'>('waiting');
    const [highScore, setHighScore] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [playerName, setPlayerName] = useState('');
    
    // Game objects state (for rendering)
    const [playerY, setPlayerY] = useState(GAME_HEIGHT - PLAYER_HEIGHT);
    const [obstacles, setObstacles] = useState<Obstacle[]>([]);
    const [score, setScore] = useState(0);
    const [backgroundX, setBackgroundX] = useState(0);

    // Refs for mutable game logic state that persists across renders
    const gameLoopRef = useRef<number>();
    const gameAreaRef = useRef<HTMLDivElement>(null);
    const playerYRef = useRef(GAME_HEIGHT - PLAYER_HEIGHT);
    const playerVelocityRef = useRef(0);
    const obstaclesRef = useRef<Obstacle[]>([]);
    const lastObstacleTimeRef = useRef(0);
    const gameSpeedRef = useRef(INITIAL_GAME_SPEED);
    const scoreRef = useRef(0);

    // Leaderboard State
    const [leaderboard, setLeaderboard] = useState<Score[]>([]);
    const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(true);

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
        
        // Reset state for rendering
        setScore(0);
        setObstacles([]);
        setPlayerY(GAME_HEIGHT - PLAYER_HEIGHT);
        setBackgroundX(0);

        // Reset mutable refs for game logic
        scoreRef.current = 0;
        playerYRef.current = GAME_HEIGHT - PLAYER_HEIGHT;
        playerVelocityRef.current = 0;
        obstaclesRef.current = [];
        gameSpeedRef.current = INITIAL_GAME_SPEED;
        lastObstacleTimeRef.current = Date.now();
    }, []);

    const handleJump = useCallback(() => {
        if (gameState === 'gameOver') {
            resetGame();
            return;
        }
        if (gameState === 'waiting') {
            resetGame();
        }
        // Check if player is on the ground
        if (playerYRef.current >= GAME_HEIGHT - PLAYER_HEIGHT) { 
            playerVelocityRef.current = JUMP_VELOCITY;
        }
    }, [gameState, resetGame]);

    // Game Loop
    useEffect(() => {
        if (gameState !== 'running') {
            if (gameLoopRef.current) {
                cancelAnimationFrame(gameLoopRef.current);
            }
            return;
        }

        const gameLoop = () => {
            // --- Player Physics ---
            playerVelocityRef.current += GRAVITY;
            playerYRef.current += playerVelocityRef.current;

            if (playerYRef.current >= GAME_HEIGHT - PLAYER_HEIGHT) {
                playerYRef.current = GAME_HEIGHT - PLAYER_HEIGHT;
                playerVelocityRef.current = 0;
            }

            // --- Background Scroll ---
            setBackgroundX(x => (x - gameSpeedRef.current / 2) % 1600);

            // --- Obstacle Movement & Collision ---
            const playerHitbox = { x: PLAYER_X_POSITION + 5, y: playerYRef.current + 5, width: PLAYER_WIDTH - 10, height: PLAYER_HEIGHT - 10 };
            let collisionDetected = false;
            
            const nextObstacles: Obstacle[] = [];
            for (const obs of obstaclesRef.current) {
                const movedObs = { ...obs, x: obs.x - gameSpeedRef.current };

                if (movedObs.x + movedObs.width > 0) {
                    nextObstacles.push(movedObs);

                    const obsHitbox = { x: movedObs.x + 2, y: movedObs.y, width: movedObs.width - 4, height: movedObs.height };
                    if (
                        playerHitbox.x < obsHitbox.x + obsHitbox.width &&
                        playerHitbox.x + playerHitbox.width > obsHitbox.x &&
                        playerHitbox.y < obsHitbox.y + obsHitbox.height &&
                        playerHitbox.y + playerHitbox.height > obsHitbox.y
                    ) {
                        collisionDetected = true;
                    }
                }
            }
            
            // --- Obstacle Spawning ---
            const now = Date.now();
            if (now - lastObstacleTimeRef.current > Math.max(900, 2200 - gameSpeedRef.current * 100)) {
                lastObstacleTimeRef.current = now;
                const newObstacle: Obstacle = Math.random() > 0.4 ?
                    { x: GAME_WIDTH, y: GAME_HEIGHT - 30, width: 20, height: 30, type: 'cone' } :
                    { x: GAME_WIDTH, y: GAME_HEIGHT - 180, width: 40, height: 20, type: 'drone' };
                nextObstacles.push(newObstacle);
            }
            
            obstaclesRef.current = nextObstacles;

            if (collisionDetected) {
                if (navigator.vibrate) navigator.vibrate(200);
                setGameState('gameOver');
                const finalScore = Math.floor(scoreRef.current / 10);
                if (finalScore > highScore) {
                    setHighScore(finalScore);
                    localStorage.setItem('taxiRushHighScore', finalScore.toString());
                }
                return; // Stop the loop
            }

            // --- Update Score & Speed ---
            scoreRef.current += 1;
            gameSpeedRef.current += GAME_SPEED_INCREMENT;
            
            // --- Sync state for rendering ---
            setPlayerY(playerYRef.current);
            setObstacles(obstaclesRef.current);
            setScore(Math.floor(scoreRef.current / 10));

            gameLoopRef.current = requestAnimationFrame(gameLoop);
        };
        
        gameLoopRef.current = requestAnimationFrame(gameLoop);

        return () => {
            if (gameLoopRef.current) {
                cancelAnimationFrame(gameLoopRef.current);
            }
        };
    }, [gameState, highScore]);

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
        const gameArea = gameAreaRef.current;
        gameArea?.addEventListener('touchstart', handleTouchStart, { passive: false });
        
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            gameArea?.removeEventListener('touchstart', handleTouchStart);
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
            const user = await getAuthenticatedUser();
            await addDoc(collection(db, "taxiRushScores"), {
                name: playerName.trim(),
                score: Math.floor(scoreRef.current / 10),
                ownerId: user.uid,
                createdAt: serverTimestamp(),
            });
            toast({ title: "Score Submitted!", description: "You're on the leaderboard!" });
            setPlayerName('');
            setGameState('waiting');
        } catch (error) {
            console.error("Error submitting score: ", error);
            toast({ title: "Submission Failed", description: "Could not submit score. Please try again.", variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handlePlayAgain = () => {
        setGameState('waiting');
    }

    return (
        <div className="flex flex-col gap-8 items-center w-full">
            {/* Game Area */}
            <div className="w-full mx-auto">
                <div 
                    ref={gameAreaRef}
                    className="relative bg-sky-300 dark:bg-sky-900 overflow-hidden border-2 border-primary rounded-lg w-full aspect-[1200/600]"
                >
                    <CityBackground offsetX={backgroundX} />
                    <div className="absolute top-2 left-2 text-primary-foreground font-bold text-lg z-20 p-1 bg-black/30 rounded-md">Score: {score}</div>
                    <div className="absolute top-2 right-2 text-primary-foreground font-bold text-lg z-20 p-1 bg-black/30 rounded-md">High Score: {highScore}</div>

                    {/* Ground */}
                    <div className="absolute bottom-0 left-0 w-full h-2 bg-gray-600 z-10"></div>
                    
                    {/* Game Objects */}
                    <div style={{ position: 'absolute', zIndex: 20, top: playerY, left: PLAYER_X_POSITION }}><Taxi /></div>

                    {obstacles.map((obs, i) => (
                        <div key={i} style={{ position: 'absolute', zIndex: 20, left: obs.x, top: obs.y }}>
                            {obs.type === 'cone' ? <Cone /> : <Drone />}
                        </div>
                    ))}

                    {/* Game State Overlays */}
                    {gameState === 'waiting' && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 z-30 cursor-pointer" onClick={handleJump}>
                            <h3 className="text-3xl font-bold text-white">Taxi Rush</h3>
                            <p className="text-white mt-2">Press Space or Tap to Start</p>
                        </div>
                    )}
                </div>
            </div>
            
             {/* Leaderboard */}
            <div className="w-full max-w-lg mx-auto">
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
                                        <TableCell className="text-right">{s.score}</TableCell>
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
            <Dialog open={gameState === 'gameOver'} onOpenChange={(open) => !open && setGameState('waiting')}>
                <DialogContent onPointerDownOutside={(e) => e.preventDefault()} className="sm:max-w-[425px]">
                  <DialogHeader>
                      <DialogTitle>Game Over!</DialogTitle>
                      <DialogDescription>
                          Your final score was <strong>{score}</strong>. Enter your name to submit to the global leaderboard.
                      </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                      <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="name" className="text-right">Name</Label>
                          <Input id="name" value={playerName} onChange={e => setPlayerName(e.target.value)} className="col-span-3" />
                      </div>
                  </div>
                  <DialogFooter>
                      <Button variant="outline" onClick={handlePlayAgain}>Play Again</Button>
                      <Button onClick={handleSubmitScore} disabled={isSubmitting || !playerName.trim()}>
                          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Submit Score
                      </Button>
                  </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default MinibusJumper;
