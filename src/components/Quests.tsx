
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle, Route, ArrowRight, Award, Circle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import Link from 'next/link';

const QUEST_STATUS_KEY = 'quest_status';

export interface Quest {
    id: string;
    from: string;
    to: string;
    xp: number;
    description: string;
}

// Sample quests. In a real app, these would come from a server.
const allQuests: Quest[] = [
    { id: 'quest1', from: 'Rosebank', to: 'Sandton', xp: 100, description: 'Travel the popular commuter route from Rosebank to Sandton.' },
    { id: 'quest2', from: 'Bree Street Rank', to: 'Fourways Mall', xp: 150, description: 'Take a trip from the bustling Bree Street Rank to the Fourways shopping district.' },
    { id: 'quest3', from: 'Centurion', to: 'Pretoria CBD', xp: 120, description: 'Journey from the suburban hub of Centurion to the heart of the capital.' },
    { id: 'quest4', from: 'Mamelodi', to: 'Menlyn', xp: 80, description: 'A classic trip from Mamelodi to the Menlyn shopping centre.' },
];

const Quests = () => {
    const { toast } = useToast();
    const [completedQuests, setCompletedQuests] = useState<Set<string>>(new Set());
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
        try {
            const storedStatus = localStorage.getItem(QUEST_STATUS_KEY);
            if (storedStatus) {
                setCompletedQuests(new Set(JSON.parse(storedStatus)));
            }
        } catch (error) {
            console.error("Failed to load quest status from local storage", error);
        }
    }, []);

    const activeQuests = allQuests.filter(q => !completedQuests.has(q.id));
    const finishedQuests = allQuests.filter(q => completedQuests.has(q.id));

    if (!isClient) {
        // Render a loading state or nothing on the server
        return <div className="text-center p-8">Loading quests...</div>;
    }
    
    return (
        <div className="space-y-6">
            <Tabs defaultValue="active">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="active">Active</TabsTrigger>
                    <TabsTrigger value="completed">Completed</TabsTrigger>
                </TabsList>
                <TabsContent value="active">
                    <AnimatePresence>
                        <div className="space-y-4">
                            {activeQuests.length > 0 ? activeQuests.map((quest, index) => (
                                <motion.div
                                    key={quest.id}
                                    layout
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0, transition: { delay: index * 0.1 } }}
                                    exit={{ opacity: 0, x: -50 }}
                                >
                                    <Card className="border-primary/50 bg-primary/10">
                                        <CardHeader>
                                            <CardTitle className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <Route className="h-5 w-5 text-primary" />
                                                    <span>{quest.from} <ArrowRight className="inline-block h-4 w-4" /> {quest.to}</span>
                                                </div>
                                                <span className="text-lg font-bold text-yellow-400">+{quest.xp} XP</span>
                                            </CardTitle>
                                            <CardDescription>{quest.description}</CardDescription>
                                        </CardHeader>
                                         <CardContent>
                                            <p className="text-sm text-muted-foreground">
                                                To complete, go to the <Link href="/rank-finder" className="text-primary underline hover:text-primary/80">Rank Finder</Link> and discover the destination rank.
                                            </p>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            )) : (
                                <div className="text-center text-muted-foreground p-8">
                                    <Award className="h-12 w-12 mx-auto mb-4" />
                                    <h3 className="font-semibold text-lg">All Quests Completed!</h3>
                                    <p>Check back later for new challenges.</p>
                                </div>
                            )}
                        </div>
                    </AnimatePresence>
                </TabsContent>
                <TabsContent value="completed">
                    <div className="space-y-4">
                         {finishedQuests.length > 0 ? finishedQuests.map(quest => (
                            <Card key={quest.id} className="bg-muted/50 border-dashed">
                                <CardHeader>
                                    <CardTitle className="flex items-center justify-between text-muted-foreground">
                                        <div className="flex items-center gap-2">
                                            <CheckCircle className="h-5 w-5 text-green-500" />
                                            <span className="line-through">{quest.from} to {quest.to}</span>
                                        </div>
                                        <span className="text-lg font-bold text-green-500">+{quest.xp} XP</span>
                                    </CardTitle>
                                </CardHeader>
                            </Card>
                        )) : (
                             <div className="text-center text-muted-foreground p-8">
                                <Circle className="h-12 w-12 mx-auto mb-4" />
                                <h3 className="font-semibold text-lg">No Quests Completed Yet</h3>
                                <p>Finish an active quest to see it here.</p>
                            </div>
                        )}
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default Quests;
