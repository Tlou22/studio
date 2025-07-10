
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/context/AuthContext';
import Header from '@/components/Header';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { auth } from '@/lib/firebase';
import Image from 'next/image';

export default function LoginPage() {
  const { user, signInWithGoogle, isLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      toast({
        variant: "success",
        title: "Login Successful",
        description: "Redirecting you...",
      });
      router.push('/admin'); // Redirect to admin panel after login
    } catch (error: any) {
      console.error("Authentication failed", error);
      toast({
        variant: "destructive",
        title: "Authentication Error",
        description: error.message || "An unknown error occurred. Please try again.",
      });
    }
  };
  
  // If user is already logged in, redirect them away
  useEffect(() => {
    if (!isLoading && user) {
        router.push('/');
    }
  }, [user, isLoading, router]);

  const isAuthDisabled = !auth;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow flex items-center justify-center p-4">
        <Card className="w-full max-w-sm">
            <CardHeader className="text-center">
              <CardTitle>Admin Sign In</CardTitle>
              <CardDescription>
                Sign in with your Google account to access admin features.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
               {isAuthDisabled && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Auth Unavailable</AlertTitle>
                  <AlertDescription>
                    Authentication is not configured. Please add your Firebase credentials.
                  </AlertDescription>
                </Alert>
              )}
               <Button onClick={handleSignIn} className="w-full" disabled={isAuthDisabled || isLoading}>
                    {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <Image src="/assets/google.svg" alt="Google" width={20} height={20} className="mr-2"/>
                    )}
                    {isLoading ? 'Loading...' : 'Sign in with Google'}
              </Button>
            </CardContent>
        </Card>
      </main>
    </div>
  );
}
