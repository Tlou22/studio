
'use client';

import { useState, useEffect } from 'react';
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
import { Loader2, AlertTriangle, Phone } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { RecaptchaVerifier } from 'firebase/auth';

const emailSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
});

const phoneSchema = z.object({
    phoneNumber: z.string().min(10, { message: "Please enter a valid phone number with country code." }),
    otp: z.string().optional(),
});

const formSchema = z.union([emailSchema, phoneSchema]);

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
  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email');
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [isOtpSent, setIsOtpSent] = useState(false);

  useEffect(() => {
    if (authMethod !== 'phone') return;
    
    // Initialize reCAPTCHA verifier only when this page is mounted,
    // the auth service is available, and the container div exists.
    if (authContext.auth && !window.recaptchaVerifier && document.getElementById('recaptcha-container')) {
      window.recaptchaVerifier = new RecaptchaVerifier(authContext.auth, 'recaptcha-container', {
        'size': 'invisible',
        'callback': (response: any) => {
          // reCAPTCHA solved, allow signInWithPhoneNumber.
        }
      });
      // This renders the reCAPTCHA widget.
      window.recaptchaVerifier.render().catch((error) => {
          console.error("reCAPTCHA render error:", error);
          toast({
              variant: "destructive",
              title: "reCAPTCHA Error",
              description: "Could not render the reCAPTCHA widget. Phone sign-in may not work."
          });
      });
    }
  }, [authContext.auth, authMethod, toast]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(authMethod === 'email' ? emailSchema : phoneSchema),
    defaultValues: {
      email: '',
      password: '',
      phoneNumber: '',
      otp: '',
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (authMethod === 'email' && 'email' in values) {
      try {
        if (isLoginMode) {
          await authContext.signInWithEmail(values.email!, values.password!);
        } else {
          await authContext.createUserWithEmail(values.email!, values.password!);
        }
        toast({
          variant: "success",
          title: isLoginMode ? "Login Successful" : "Account Created",
          description: "Redirecting you to the homepage...",
        });
        router.push('/');
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Authentication Error",
          description: error.message || "An unknown error occurred. Please try again.",
        });
      }
    } else if (authMethod === 'phone' && 'phoneNumber' in values) {
        if (!isOtpSent) {
            try {
                if (!window.recaptchaVerifier) {
                    throw new Error("reCAPTCHA verifier not initialized.");
                }
                await authContext.signInWithPhone(values.phoneNumber!, window.recaptchaVerifier);
                setIsOtpSent(true);
                toast({
                    variant: "success",
                    title: "OTP Sent",
                    description: "Check your phone for the verification code.",
                });
            } catch (error: any) {
                toast({
                    variant: "destructive",
                    title: "Phone Sign-In Error",
                    description: error.message || "Could not send OTP. Please try again.",
                });
            }
        } else {
             try {
                await authContext.verifyOtp(values.otp!);
                toast({
                    variant: "success",
                    title: "Login Successful",
                    description: "Redirecting you to the homepage...",
                });
                router.push('/');
            } catch (error: any) {
                toast({
                    variant: "destructive",
                    title: "Verification Error",
                    description: error.message || "Invalid OTP. Please try again.",
                });
            }
        }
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

  const switchAuthMethod = (method: 'email' | 'phone') => {
    setAuthMethod(method);
    setIsOtpSent(false);
    form.reset();
  }

  const isAuthDisabled = !authContext.auth;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow flex items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <fieldset disabled={isAuthDisabled || authContext.isLoading} className="space-y-4">
            <CardHeader className="text-center">
              <CardTitle>{isLoginMode ? 'Sign In' : 'Create Account'} :)</CardTitle>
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
               <div className="flex justify-center gap-2">
                    <Button variant={authMethod === 'email' ? 'secondary' : 'ghost'} onClick={() => switchAuthMethod('email')}>Email</Button>
                    <Button variant={authMethod === 'phone' ? 'secondary' : 'ghost'} onClick={() => switchAuthMethod('phone')}>Phone</Button>
                </div>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  {authMethod === 'email' ? (
                    <>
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
                    </>
                  ) : (
                    <>
                        <FormField
                            control={form.control}
                            name="phoneNumber"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>Phone Number</FormLabel>
                                <FormControl>
                                <Input type="tel" placeholder="+1 650-555-3434" {...field} disabled={isOtpSent} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                        {isOtpSent && (
                             <FormField
                                control={form.control}
                                name="otp"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Verification Code</FormLabel>
                                    <FormControl>
                                    <Input type="text" placeholder="123456" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                        )}
                        <div id="recaptcha-container"></div>
                        <Button type="submit" className="w-full">
                            {authContext.isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Phone className="mr-2 h-4 w-4" />}
                            {isOtpSent ? 'Verify Code' : 'Send Code'}
                        </Button>
                    </>
                  )}
                </form>
              </Form>
                 <div className="flex items-center space-x-2">
                    <Separator className="flex-1" />
                    <span className="text-xs text-muted-foreground">OR</span>
                    <Separator className="flex-1" />
                </div>
                 <Button variant="outline" className="w-full" onClick={handleGoogleSignIn}>
                    <GoogleIcon className="mr-2 h-5 w-5" />
                    {isLoginMode ? 'Sign in with Google' : 'Sign up with Google'}
                </Button>
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
              {authMethod === 'email' && (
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
               )}
            </CardFooter>
          </fieldset>
        </Card>
      </main>
    </div>
  );
}
