
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Header from '@/components/Header';
import { useAuth } from '@/context/AuthContext';
import { Loader2, ShieldAlert, UserCheck, Search, ListChecks, Mic } from 'lucide-react';
import CommunityFares from '@/components/CommunityFares';
import RankFinder from '@/components/RankFinder';
import VoiceSigns from '@/components/VoiceSigns';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";


export default function AdminPage() {
    const { user, isAdmin, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
        );
    }
    
    if (!user) {
         return (
             <div className="min-h-screen bg-background text-foreground flex flex-col">
                <Header />
                <main className="flex-grow flex items-center justify-center p-4">
                    <Card className="w-full max-w-md text-center">
                        <CardHeader>
                            <CardTitle className="text-destructive flex items-center justify-center gap-2"><ShieldAlert />Access Denied</CardTitle>
                             <CardDescription>You must be signed in to view this page.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button asChild>
                                <Link href="/login">Go to Login</Link>
                            </Button>
                        </CardContent>
                    </Card>
                </main>
            </div>
         );
    }

    if (!isAdmin) {
         return (
             <div className="min-h-screen bg-background text-foreground flex flex-col">
                <Header />
                <main className="flex-grow flex items-center justify-center p-4">
                    <Card className="w-full max-w-md text-center">
                        <CardHeader>
                            <CardTitle className="text-destructive flex items-center justify-center gap-2"><ShieldAlert />Permission Required</CardTitle>
                            <CardDescription>Your account does not have admin privileges.</CardDescription>
                        </CardHeader>
                         <CardContent>
                            <p className="text-sm text-muted-foreground">
                                Administrative access must be granted manually by a developer using the project's command-line interface.
                            </p>
                         </CardContent>
                    </Card>
                </main>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <Header />
            <main className="flex-grow p-4 md:p-8">
                 <div className="max-w-7xl mx-auto">
                     <Card className="bg-card">
                        <CardHeader>
                            <CardTitle className="text-primary flex items-center gap-2"><UserCheck />Admin Panel</CardTitle>
                            <CardDescription>Moderate community-submitted content and manage voice signs. Use the tabs below to switch between fares, ranks, and voice features.</CardDescription>
                        </CardHeader>
                        <CardContent>
                           <Tabs defaultValue="fares" className="w-full">
                                <TabsList className="grid w-full grid-cols-3">
                                    <TabsTrigger value="fares"><ListChecks className="mr-2 h-4 w-4" />Community Fares</TabsTrigger>
                                    <TabsTrigger value="ranks"><Search className="mr-2 h-4 w-4" />Rank Finder</TabsTrigger>
                                    <TabsTrigger value="voice"><Mic className="mr-2 h-4 w-4" />Voice Signs</TabsTrigger>
                                </TabsList>
                                <TabsContent value="fares" className="mt-4">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Manage Fares</CardTitle>
                                            <CardDescription>Review, edit, or delete individual fare submissions. Your actions will affect fare calculations and rank data across the app.</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <CommunityFares />
                                        </CardContent>
                                    </Card>
                                </TabsContent>
                                <TabsContent value="ranks" className="mt-4">
                                     <Card>
                                        <CardHeader>
                                            <CardTitle>Manage Ranks</CardTitle>
                                            <CardDescription>A "Rank" is a collection of user submissions for the same location. Deleting a rank removes all associated submissions permanently. To edit a rank's details, modify its source submissions in the "Community Fares" tab.</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <RankFinder />
                                        </CardContent>
                                    </Card>
                                </TabsContent>
                                <TabsContent value="voice" className="mt-4">
                                     <Card>
                                        <CardHeader>
                                            <CardTitle>Manage Voice Signs</CardTitle>
                                            <CardDescription>Manage all voice signs and custom audio phrases. You can re-record default signs or create, edit, and delete entirely new phrases.</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <VoiceSigns />
                                        </CardContent>
                                    </Card>
                                </TabsContent>
                            </Tabs>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
