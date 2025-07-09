
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Header from '@/components/Header';
import { useAuth } from '@/context/AuthContext';
import { Loader2, ShieldAlert, UserCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';

export default function AdminPage() {
    const { user, isAdmin, isLoading, logOut } = useAuth();
    const [isClaiming, setIsClaiming] = useState(false);
    const { toast } = useToast();

    const handleClaimAdmin = async () => {
        if (!user) {
            toast({ title: "Please sign in first.", variant: "destructive" });
            return;
        }
        
        const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
        if (!projectId) {
            toast({ title: "Configuration Error", description: "Firebase Project ID is not configured.", variant: "destructive" });
            return;
        }

        setIsClaiming(true);
        try {
            const token = await user.getIdToken();
            const functionUrl = `https://us-central1-${projectId}.cloudfunctions.net/setupInitialAdmin`;
            
            const response = await fetch(functionUrl, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const result = await response.json();

            if (!response.ok) {
                 // Use the error message from the backend if available
                throw new Error(result.error?.message || `Request failed with status ${response.status}`);
            }

            toast({
                variant: "success",
                title: "Success!",
                description: result.data.message,
                duration: 9000
            });
            // Log out the user so they can sign back in to get the new custom claim.
            await logOut();
        } catch (error: any) {
            console.error("Error claiming admin role:", error);
            toast({
                variant: "destructive",
                title: "Error",
                description: error.message || "Could not claim admin role. Make sure the function is deployed and has correct CORS settings.",
            });
        } finally {
            setIsClaiming(false);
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
                         <CardContent>
                            <p className="text-sm text-muted-foreground mb-4">
                                If you are the first administrator for this project, you can claim your role here. This can only be done once.
                            </p>
                            <Button onClick={handleClaimAdmin} disabled={isClaiming}>
                                {isClaiming && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Become First Admin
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
                 <div className="max-w-5xl mx-auto">
                     <Card className="bg-card">
                        <CardHeader>
                            <CardTitle className="text-primary flex items-center gap-2"><UserCheck />Admin Panel</CardTitle>
                            <CardDescription>Welcome, Admin! This is where you will manage the app's content.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p>Admin tools will be built here.</p>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
