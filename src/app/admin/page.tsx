
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Header from '@/components/Header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, ShieldCheck, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function AdminPage() {
  const { user, isAdmin, isLoading } = useAuth();
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.push('/signin');
      } else if (!isAdmin) {
        router.push('/');
      }
      setAuthChecked(true);
    }
  }, [user, isAdmin, isLoading, router]);

  if (isLoading || !authChecked) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) {
    // This is a fallback, useEffect should have already redirected
    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
            <Card className="max-w-md text-center">
                <CardHeader>
                    <CardTitle className="text-destructive">Access Denied</CardTitle>
                    <CardDescription>You do not have permission to view this page.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Button asChild>
                        <Link href="/">
                            <Home className="mr-2 h-4 w-4" /> Go to Homepage
                        </Link>
                    </Button>
                </CardContent>
            </Card>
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
              <CardTitle className="text-primary flex items-center">
                <ShieldCheck className="w-6 h-6 mr-2" />
                Admin Panel
              </CardTitle>
              <CardDescription>Welcome, administrator. This is your control center.</CardDescription>
            </CardHeader>
            <CardContent>
              <p>This is where you would manage users, settings, or other administrative tasks.</p>
              {/* Future admin components will go here */}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
