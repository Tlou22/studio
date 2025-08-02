
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Loader2, RefreshCw, Lightbulb, Gamepad2, Award } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import useSound from 'use-sound';

const wordList: Record<string, { word: string; hint: string }[]> = {
  Animals: [
    { word: 'elephant', hint: 'A giant mammal with a long trunk.' },
    { word: 'giraffe', hint: 'The tallest living terrestrial animal.' },
    { word: 'penguin', hint: 'A flightless bird found in the Southern Hemisphere.' },
    { word: 'crocodile', hint: 'A large predatory semi-aquatic reptile.' },
    { word: 'kangaroo', hint: 'A marsupial from Australia known for hopping.' },
  ],
  Movies: [
    { word: 'inception', hint: 'A thief who steals information by entering the subconscious.' },
    { word: 'titanic', hint: 'A famous ship that sank in 1912.' },
    { word: 'avatar', hint: 'Humans remotely control alien bodies on a lush world.' },
    { word: 'jurassic', hint: 'A theme park of cloned dinosaurs runs amok.' },
    { word: 'frozen', hint: 'A queen with icy powers accidentally curses her kingdom.' },
  ],
  'World Countries': [
    { word: 'brazil', hint: 'The largest country in South America.' },
    { word: 'japan', hint: 'An island nation known for sushi and samurai.' },
    { word: 'egypt', hint: 'Home to ancient pyramids and the Sphinx.' },
    { word: 'canada', hint: 'A large North American country known for maple syrup.' },
    { word: 'australia', hint: 'A country and continent surrounded by oceans.' },
  ],
  Technology: [
    { word: 'internet', hint: 'A global network of computers.' },
    { word: 'bluetooth', hint: 'A short-range wireless technology standard.' },
    { word: 'smartphone', hint: 'A mobile phone with an advanced operating system.' },
    { word: 'algorithm', hint: 'A set of rules to be followed in calculations.' },
    { word: 'software', hint: 'The programs and other operating information used by a computer.' },
  ],
  Food: [
    { word: 'pizza', hint: 'A dish of Italian origin, consisting of a flat, round base of dough.' },
    { word: 'sushi', hint: 'A Japanese dish of prepared vinegared rice.' },
    { word: 'hamburger', hint: 'A sandwich consisting of one or more cooked patties of ground meat.' },
    { word: 'chocolate', hint: 'A sweet, brown food preparation of roasted and ground cacao seeds.' },
    { word: 'spaghetti', hint: 'A long, thin, solid, cylindrical pasta.' },
  ],
};

const categories = Object.keys(wordList);
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');
const MAX_WRONG_GUESSES = 6;

const HangmanFigure = ({ wrongGuesses }: { wrongGuesses: number }) => {
    const parts = [
        <circle key="head" cx="140" cy="70" r="20" stroke="currentColor" strokeWidth="4" fill="none" />,
        <line key="body" x1="140" y1="90" x2="140" y2="150" stroke="currentColor" strokeWidth="4" />,
        <line key="right-arm" x1="140" y1="120" x2="110" y2="100" stroke="currentColor" strokeWidth="4" />,
        <line key="left-arm" x1="140" y1="120" x2="170" y2="100" stroke="currentColor" strokeWidth="4" />,
        <line key="right-leg" x1="140" y1="150" x2="110" y2="180" stroke="currentColor" strokeWidth="4" />,
        <line key="left-leg" x1="140" y1="150" x2="170" y2="180" stroke="currentColor" strokeWidth="4" />,
    ];

    return (
        <svg viewBox="0 0 250 250" className="w-48 h-48 md:w-64 md:h-64">
            {/* Gallow */}
            <line x1="60" y1="230" x2="120" y2="230" stroke="currentColor" strokeWidth="4" />
            <line x1="90" y1="230" x2="90" y2="30" stroke="currentColor" strokeWidth="4" />
            <line x1="90" y1="30" x2="140" y2="30" stroke="currentColor" strokeWidth="4" />
            <line x1="140" y1="30" x2="140" y2="50" stroke="currentColor" strokeWidth="4" />
            {/* Man */}
            {parts.slice(0, wrongGuesses)}
        </svg>
    );
};

const Hangman = () => {
    const [gameState, setGameState] = useState<'setup' | 'playing' | 'won' | 'lost'>('setup');
    const [category, setCategory] = useState(categories[0]);
    const [wordToGuess, setWordToGuess] = useState('');
    const [hint, setHint] = useState('');
    const [guessedLetters, setGuessedLetters] = useState<string[]>([]);
    const [showHint, setShowHint] = useState(false);
    const [wins, setWins] = useState(0);

    const [playGameOver] = useSound('/audio/gameover.wav');

    const wrongGuesses = guessedLetters.filter(letter => !wordToGuess.includes(letter)).length;
    const isGameWon = wordToGuess && wordToGuess.split('').every(letter => guessedLetters.includes(letter));
    const isGameLost = wrongGuesses >= MAX_WRONG_GUESSES;
    
    useEffect(() => {
        try {
            const savedWins = localStorage.getItem('hangmanWins');
            if (savedWins) {
                setWins(JSON.parse(savedWins));
            }
        } catch (error) {
            console.error("Could not load wins from localStorage", error);
        }
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem('hangmanWins', JSON.stringify(wins));
        } catch (error) {
            console.error("Could not save wins to localStorage", error);
        }
    }, [wins]);


    const startGame = useCallback(() => {
        setGameState('playing');
        setGuessedLetters([]);
        setShowHint(false);
        
        const categoryWords = wordList[category];
        const { word, hint: newHint } = categoryWords[Math.floor(Math.random() * categoryWords.length)];
        
        setWordToGuess(word.toLowerCase());
        setHint(newHint);
    }, [category]);

    useEffect(() => {
        if (gameState === 'playing') {
            if (isGameWon) {
                setGameState('won');
                setWins(prev => prev + 1);
            }
            if (isGameLost) {
                setGameState('lost');
                playGameOver();
            }
        }
    }, [isGameWon, isGameLost, guessedLetters, gameState, playGameOver]);

    const handleGuess = (letter: string) => {
        if (gameState !== 'playing' || guessedLetters.includes(letter)) return;
        setGuessedLetters(prev => [...prev, letter]);
    };

    if (gameState === 'setup') {
        return (
             <Card className="w-full max-w-md">
                <CardContent className="p-6 space-y-6">
                    <div className="text-center">
                        <h3 className="text-xl font-semibold">Game Setup</h3>
                        <p className="text-muted-foreground">Choose a category for the word.</p>
                    </div>
                    <div className="flex justify-center items-center gap-2 p-3 rounded-md bg-muted border">
                        <Award className="w-6 h-6 text-yellow-500" />
                        <span className="font-semibold text-lg">Total Wins: {wins}</span>
                    </div>
                    <div className="space-y-2">
                        <Label>Category</Label>
                        <RadioGroup defaultValue={category} onValueChange={setCategory} className="flex flex-wrap gap-x-4 gap-y-2">
                            {categories.map(cat => (
                                <div key={cat} className="flex items-center space-x-2">
                                    <RadioGroupItem value={cat} id={cat} />
                                    <Label htmlFor={cat}>{cat}</Label>
                                </div>
                            ))}
                        </RadioGroup>
                    </div>
                    <Button onClick={startGame} className="w-full">
                        <Gamepad2 className="mr-2 h-4 w-4" /> Start Game
                    </Button>
                </CardContent>
            </Card>
        );
    }
    
    if (gameState === 'loading') {
        return (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
                <Loader2 className="w-12 h-12 animate-spin text-primary" />
                <p className="text-lg text-muted-foreground">Generating word for "{category}"...</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center gap-4 w-full">
            <div className="w-full flex justify-end gap-2">
                <Button variant="outline" onClick={() => setGameState('setup')}>Change Category</Button>
                <Button onClick={startGame}><RefreshCw className="mr-2 h-4 w-4" /> New Game</Button>
            </div>
            
            <HangmanFigure wrongGuesses={wrongGuesses} />

            <AnimatePresence>
                {gameState === 'won' || gameState === 'lost' ? (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center"
                    >
                        <h2 className="text-3xl font-bold">
                            {gameState === 'won' ? '🎉 You Won! 🎉' : '😥 Game Over 😥'}
                        </h2>
                        <p className="text-muted-foreground">The word was: <span className="font-bold text-foreground">{wordToGuess}</span></p>
                    </motion.div>
                ) : (
                    <div className="flex items-center gap-2 md:gap-4 tracking-[0.2em] md:tracking-[0.3em] font-mono text-2xl md:text-4xl">
                        {wordToGuess.split('').map((letter, index) => (
                            <span key={index} className="border-b-2 border-primary w-8 h-10 md:w-10 md:h-12 flex items-center justify-center">
                                {guessedLetters.includes(letter) ? letter.toUpperCase() : ''}
                            </span>
                        ))}
                    </div>
                )}
            </AnimatePresence>

            <AnimatePresence>
            {showHint && (
                <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="italic text-center text-muted-foreground"
                >
                    Hint: {hint}
                </motion.div>
            )}
            </AnimatePresence>

            <Button variant="ghost" onClick={() => setShowHint(s => !s)} disabled={showHint || gameState !== 'playing'}>
                <Lightbulb className="mr-2 h-4 w-4" /> Get a Hint
            </Button>
            
            <div className="flex flex-wrap justify-center gap-2 max-w-lg">
                {ALPHABET.map(letter => (
                    <Button
                        key={letter}
                        variant="outline"
                        size="icon"
                        className={cn("w-9 h-9 md:w-10 md:h-10", guessedLetters.includes(letter) && "bg-muted text-muted-foreground")}
                        onClick={() => handleGuess(letter)}
                        disabled={gameState !== 'playing' || guessedLetters.includes(letter)}
                    >
                        {letter.toUpperCase()}
                    </Button>
                ))}
            </div>
        </div>
    );
};

export default Hangman;
