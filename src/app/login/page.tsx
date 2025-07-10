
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
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const formSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
});

export default function LoginPage() {
  const { createUserWithEmail, signInWithEmail, isLoading } = useAuth();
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
        if (!signInWithEmail) throw new Error("Sign in function not available.");
        await signInWithEmail(values.email, values.password);
      } else {
        if (!createUserWithEmail) throw new Error("Create user function not available.");
        await createUserWithEmail(values.email, values.password);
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

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow flex items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <CardHeader className="text-center">
                <CardTitle>{isLoginMode ? 'Sign In' : 'Create Account'}</CardTitle>
                <CardDescription>
                  {isLoginMode ? 'Enter your credentials to access your account.' : 'Create an account to get started.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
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
              </CardContent>
              <CardFooter className="flex flex-col gap-4">
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  {isLoading ? 'Processing...' : (isLoginMode ? 'Sign In' : 'Create Account')}
                </Button>
                 <Button
                    type="button"
                    variant="link"
                    className="text-sm"
                    onClick={() => {
                        setIsLoginMode(!isLoginMode);
                        form.reset();
                    }}
                >
                    {isLoginMode ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
                </Button>
                <p>:)</p>
              </CardFooter>
            </form>
          </Form>
        </Card>
      </main>
    </div>
  );
}
