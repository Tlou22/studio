
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { onAuthStateChanged, signOut, type User, RecaptchaVerifier, signInWithPhoneNumber, type ConfirmationResult } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  isLoading: boolean;
  logOut: () => Promise<void>;
  setupRecaptcha: (elementId: string) => Promise<RecaptchaVerifier | null>;
  signInWithPhone: (phoneNumber: string, appVerifier: RecaptchaVerifier) => Promise<ConfirmationResult | null>;
  verifyOtp: (confirmationResult: ConfirmationResult, otp: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  const logOut = async () => {
    try {
      await signOut(auth);
      router.push('/');
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };
  
  const setupRecaptcha = async (elementId: string): Promise<RecaptchaVerifier | null> => {
    if (!auth) return null;
    // Ensure this only runs on the client
    if (typeof window === 'undefined') return null;

    try {
        // To avoid re-creating the verifier, we can attach it to the window object
        if ((window as any).recaptchaVerifier) {
            (window as any).recaptchaVerifier.clear();
        }

        const recaptchaVerifier = new RecaptchaVerifier(auth, elementId, {
            'size': 'invisible',
            'callback': (response: any) => {
                // reCAPTCHA solved, allow signInWithPhoneNumber.
            }
        });
        (window as any).recaptchaVerifier = recaptchaVerifier;
        return recaptchaVerifier;
    } catch (error) {
        console.error("Error setting up reCAPTCHA", error);
        toast({ title: "reCAPTCHA Error", description: "Could not initialize sign-in verifier. Please refresh the page.", variant: "destructive" });
        return null;
    }
  };

  const signInWithPhone = async (phoneNumber: string, appVerifier: RecaptchaVerifier): Promise<ConfirmationResult | null> => {
    if (!auth) return null;
    try {
        const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
        return confirmationResult;
    } catch (error) {
        console.error("Error sending OTP", error);
        toast({ title: "OTP Error", description: "Failed to send verification code. Please check the phone number and try again.", variant: "destructive" });
        appVerifier.clear();
        return null;
    }
  };
  
  const verifyOtp = async (confirmationResult: ConfirmationResult, otp: string) => {
    try {
        await confirmationResult.confirm(otp);
        toast({ variant: "success", title: "Signed In!", description: "You have successfully signed in." });
        router.push('/');
    } catch (error) {
        console.error("Error verifying OTP", error);
        toast({ title: "Invalid Code", description: "The verification code is incorrect. Please try again.", variant: "destructive" });
        throw error; // Re-throw to handle in component
    }
  }

  useEffect(() => {
    if (!auth) {
        setIsLoading(false);
        return;
    }
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setIsLoading(true);
      if (currentUser) {
        setUser(currentUser);
        try {
            const tokenResult = await currentUser.getIdTokenResult();
            setIsAdmin(!!tokenResult.claims.admin);
        } catch (error) {
            console.error("Error getting user token:", error);
            setIsAdmin(false);
        }
      } else {
        setUser(null);
        setIsAdmin(false);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const value = {
    user,
    isAdmin,
    isLoading,
    logOut,
    setupRecaptcha,
    signInWithPhone,
    verifyOtp,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
