
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAuth } from '@/context/AuthContext';
import Header from '@/components/Header';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';

const formSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
});

const GoogleIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="24px" height="24px" {...props}>
        <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12s5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24s8.955,20,20,20s20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z" />
        <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z" />
        <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.222,0-9.655-3.356-11.303-7.962l-6.571,4.819C9.656,39.663,16.318,44,24,44z" />
        <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.574l6.19,5.238C39.901,35.636,44,28.7,44,24C44,22.659,43.862,21.35,43.611,20.083z" />
    </svg>
);


export default function LoginPage() {
  const authContext = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isLoginMode, setIsLoginMode] = useState(true);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      if (isLoginMode) {
        await authContext.signInWithEmail(values.email, values.password);
      } else {
        await authContext.createUserWithEmail(values.email, values.password);
      }
      toast({
        variant: "success",
        title: isLoginMode ? "Login Successful" : "Account Created",
        description: "Redirecting you to the homepage...",
      });
      router.push('/');
    } catch (error: any) {
      console.error("Authentication failed", error);
      toast({
        variant: "destructive",
        title: "Authentication Error",
        description: error.message || "An unknown error occurred. Please try again.",
      });
    }
  };
  
  const handleGoogleSignIn = async () => {
    try {
        await authContext.signInWithGoogle();
        // The page will redirect, so no need for router.push here
    } catch (error: any) {
         toast({
            variant: "destructive",
            title: "Google Sign-In Error",
            description: error.message || "Could not sign in with Google. Please try again.",
        });
    }
  }

  // The form is disabled if Firebase Auth is not configured.
  const isAuthDisabled = !authContext.auth;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow flex items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <fieldset disabled={isAuthDisabled || authContext.isLoading} className="space-y-4">
            <CardHeader className="text-center">
              <CardTitle>{isLoginMode ? 'Sign In' : 'Create Account'}</CardTitle>
              <CardDescription>
                {isLoginMode ? 'Enter your credentials to access your account.' : 'Create an account to get started.'}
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
               <Button variant="outline" className="w-full" onClick={handleGoogleSignIn}>
                    <GoogleIcon className="mr-2 h-5 w-5" />
                    {isLoginMode ? 'Sign in with Google' : 'Sign up with Google'}
                </Button>

                <div className="flex items-center space-x-2">
                    <Separator className="flex-1" />
                    <span className="text-xs text-muted-foreground">OR</span>
                    <Separator className="flex-1" />
                </div>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input placeholder="name@example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input type="password" placeholder="••••••••" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                   <Button type="submit" className="w-full">
                        {authContext.isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        {authContext.isLoading ? 'Processing...' : (isLoginMode ? 'Sign In with Email' : 'Create Account with Email')}
                    </Button>
                </form>
              </Form>
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
               <Button
                  type="button"
                  variant="link"
                  className="text-sm"
                  onClick={() => {
                      setIsLoginMode(!isLoginMode);
                      form.reset();
                  }}
                  disabled={authContext.isLoading}
              >
                  {isLoginMode ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
              </Button>
            </CardFooter>
          </fieldset>
        </Card>
      </main>
    </div>
  );
}
