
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
import { Loader2 } from 'lucide-react';
import type { RecaptchaVerifier, ConfirmationResult } from 'firebase/auth';

const phoneFormSchema = z.object({
  phone: z.string().min(10, { message: "Please enter a valid phone number with country code." }),
});

const otpFormSchema = z.object({
  otp: z.string().length(6, { message: "OTP must be 6 digits." }),
});


export default function SignInPage() {
  const { user, setupRecaptcha, signInWithPhone, verifyOtp } = useAuth();
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(false);
  const [appVerifier, setAppVerifier] = useState<RecaptchaVerifier | null>(null);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [isOtpSent, setIsOtpSent] = useState(false);
  
  const phoneForm = useForm<z.infer<typeof phoneFormSchema>>({
    resolver: zodResolver(phoneFormSchema),
    defaultValues: { phone: '' },
  });
  
  const otpForm = useForm<z.infer<typeof otpFormSchema>>({
    resolver: zodResolver(otpFormSchema),
    defaultValues: { otp: '' },
  });

  useEffect(() => {
    if (user) router.push('/'); // Redirect if already logged in
  }, [user, router]);
  
  // This useEffect will run once, after the component has mounted on the client
  useEffect(() => {
    // We only want to initialize reCAPTCHA once
    if (!appVerifier) {
      const initializeRecaptcha = async () => {
        // The 'recaptcha-container' must be in the DOM for this to work
        const verifier = await setupRecaptcha('recaptcha-container');
        setAppVerifier(verifier);
      }
      initializeRecaptcha();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty dependency array ensures this runs once after mount

  const onPhoneSubmit = async (values: z.infer<typeof phoneFormSchema>) => {
    if (!appVerifier) return;
    setIsLoading(true);
    const result = await signInWithPhone(values.phone, appVerifier);
    if(result) {
        setConfirmationResult(result);
        setIsOtpSent(true);
    }
    setIsLoading(false);
  };
  
  const onOtpSubmit = async (values: z.infer<typeof otpFormSchema>) => {
    if (!confirmationResult) return;
    setIsLoading(true);
    try {
        await verifyOtp(confirmationResult, values.otp);
    } catch (e) {
        // Error is handled by toast in AuthContext, just stop loading
    }
    setIsLoading(false);
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow flex items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardHeader className="text-center">
            <CardTitle>{isOtpSent ? 'Enter Verification Code' : 'Sign In with Phone :)'}</CardTitle>
            <CardDescription>
              {isOtpSent ? 'We sent a code to your phone.' : 'Please enter your phone number to continue.'}
            </CardDescription>
          </CardHeader>
          
          {!isOtpSent ? (
              <Form {...phoneForm}>
                <form onSubmit={phoneForm.handleSubmit(onPhoneSubmit)}>
                  <fieldset disabled={isLoading} className="space-y-4">
                    <CardContent>
                      <FormField control={phoneForm.control} name="phone" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone Number</FormLabel>
                            <FormControl><Input placeholder="+1 123 456 7890" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      {/* The reCAPTCHA element must be in the DOM to be initialized */}
                      <div id="recaptcha-container"></div>
                    </CardContent>
                    <CardFooter>
                      <Button type="submit" className="w-full" disabled={!appVerifier || isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Send Code
                      </Button>
                    </CardFooter>
                  </fieldset>
                </form>
              </Form>
          ) : (
              <Form {...otpForm}>
                <form onSubmit={otpForm.handleSubmit(onOtpSubmit)}>
                   <fieldset disabled={isLoading} className="space-y-4">
                        <CardContent>
                           <FormField control={otpForm.control} name="otp" render={({ field }) => (
                              <FormItem>
                                <FormLabel>6-Digit Code</FormLabel>
                                <FormControl><Input placeholder="123456" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </CardContent>
                        <CardFooter className="flex flex-col gap-4">
                           <Button type="submit" className="w-full">
                                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                Verify
                           </Button>
                           <Button variant="link" size="sm" onClick={() => setIsOtpSent(false)}>
                                Back to phone number entry
                           </Button>
                        </CardFooter>
                   </fieldset>
                </form>
              </Form>
          )}

        </Card>
      </main>
    </div>
  );
}
