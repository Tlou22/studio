
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Header from '@/components/Header';
import { useAuth } from '@/context/AuthContext';
import { Loader2, ShieldAlert, UserCheck } from 'lucide-react';
import CommunityFares from '@/components/CommunityFares';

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
                 <div className="max-w-5xl mx-auto">
                     <Card className="bg-card">
                        <CardHeader>
                            <CardTitle className="text-primary flex items-center gap-2"><UserCheck />Admin Panel</CardTitle>
                            <CardDescription>Manage community fare submissions. As an admin, you can edit or delete any fare.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <CommunityFares />
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
