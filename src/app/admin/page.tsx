
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Header from '@/components/Header';
import { useAuth } from '@/context/AuthContext';
import { Loader2, ShieldAlert, UserCheck, Search, ListChecks, ShieldQuestion } from 'lucide-react';
import CommunityFares from '@/components/CommunityFares';
import RankFinder from '@/components/RankFinder';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

export default function AdminPage() {
    const { user, isAdmin, isLoading } = useAuth();
    const [isClaimingAdmin, setIsClaimingAdmin] = useState(false);
    const { toast } = useToast();

    const handleClaimAdmin = async () => {
        if (!user) {
            toast({ variant: 'destructive', title: 'Not signed in', description: 'You must be signed in to perform this action.' });
            return;
        }

        setIsClaimingAdmin(true);
        try {
            const idToken = await user.getIdToken();

            // =================================================================================
            // IMPORTANT: PASTE YOUR DEPLOYED CLOUD FUNCTION URL HERE
            // You can find this in the Firebase Console after deploying.
            // =================================================================================
            const cloudFunctionUrl = `PASTE_YOUR_CLOUD_FUNCTION_URL_HERE`;
            // =================================================================================

            if (cloudFunctionUrl.includes('PASTE_YOUR_CLOUD_FUNCTION_URL_HERE')) {
                toast({
                    variant: 'destructive',
                    title: 'Configuration Error',
                    description: 'The Cloud Function URL is not set. Please update it in src/app/admin/page.tsx.',
                    duration: 10000,
                });
                setIsClaimingAdmin(false);
                return;
            }

            const response = await fetch(cloudFunctionUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`,
                },
            });

            const result = await response.json();

            if (!response.ok) {
                 throw new Error(result.error?.message || 'An unknown error occurred.');
            }
            
            toast({
                variant: "success",
                title: 'Success!',
                description: result.data.message,
            });
             // Force a token refresh to get the new admin claim
            await user.getIdToken(true);
            // The AuthProvider will automatically pick up the new claim on the next check
            window.location.reload();


        } catch (error: any) {
            console.error('Error claiming admin role:', error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: error.message || 'Failed to claim admin role. An admin may already exist.',
            });
        } finally {
            setIsClaimingAdmin(false);
        }
    };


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
                         <CardContent className="space-y-4">
                            <p className="text-sm text-muted-foreground">
                                No admin has been set for this project yet. If you are the owner, sign up and click the button below to become the first administrator.
                            </p>
                            <Button onClick={handleClaimAdmin} disabled={isClaimingAdmin}>
                                {isClaimingAdmin ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldQuestion className="mr-2 h-4 w-4" />}
                                {isClaimingAdmin ? 'Claiming...' : 'Become First Admin'}
                            </Button>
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
                            <CardDescription>Moderate community-submitted content. Use the tabs below to switch between fares and ranks.</CardDescription>
                        </CardHeader>
                        <CardContent>
                           <Tabs defaultValue="fares" className="w-full">
                                <TabsList className="grid w-full grid-cols-2">
                                    <TabsTrigger value="fares"><ListChecks className="mr-2 h-4 w-4" />Community Fares</TabsTrigger>
                                    <TabsTrigger value="ranks"><Search className="mr-2 h-4 w-4" />Rank Finder</TabsTrigger>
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
                            </Tabs>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
