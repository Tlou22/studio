
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { 
  onAuthStateChanged, 
  signOut, 
  type User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithRedirect,
  GoogleAuthProvider,
  getAuth,
  type Auth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult
} from 'firebase/auth';
import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { firebaseConfig } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';

// This custom hook centralizes Firebase auth logic.
const useFirebaseAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [auth, setAuth] = useState<Auth | null>(null);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const { toast } = useToast();

  // Initialize Firebase and Auth listener
  useEffect(() => {
    if (typeof window === 'undefined') {
      setIsLoading(false);
      return;
    }

    if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
        console.error("[Auth] Firebase config is missing. Auth features are disabled.");
        setIsLoading(false);
        return;
    }
    
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    const authInstance = getAuth(app);
    setAuth(authInstance);

    // This is needed for the invisible reCAPTCHA
    if (!window.recaptchaVerifier) {
        window.recaptchaVerifier = new RecaptchaVerifier(authInstance, 'recaptcha-container', {
          'size': 'invisible',
          'callback': (response: any) => {
            // reCAPTCHA solved, allow signInWithPhoneNumber.
          }
        });
    }

    const unsubscribe = onAuthStateChanged(authInstance, async (currentUser) => {
      setIsLoading(true);
      if (currentUser) {
        setUser(currentUser);
        try {
            const tokenResult = await currentUser.getIdTokenResult();
            setIsAdmin(!!tokenResult.claims.admin);
        } catch (error) {
            console.error("[Auth] Error getting user token:", error);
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

  const createUserWithEmail = useCallback(async (email: string, pass: string) => {
    if (!auth) throw new Error("Authentication service is not ready.");
    return await createUserWithEmailAndPassword(auth, email, pass);
  }, [auth]);

  const signInWithEmail = useCallback(async (email: string, pass: string) => {
    if (!auth) throw new Error("Authentication service is not ready.");
    return await signInWithEmailAndPassword(auth, email, pass);
  }, [auth]);

  const signInWithGoogle = useCallback(async () => {
    if (!auth) {
        toast({ title: "Error", description: "Authentication service not ready.", variant: "destructive" });
        return;
    }
    const provider = new GoogleAuthProvider();
    await signInWithRedirect(auth, provider);
  }, [auth, toast]);

  const signInWithPhone = useCallback(async (phoneNumber: string) => {
      if (!auth || !window.recaptchaVerifier) throw new Error("Authentication service or reCAPTCHA not ready.");
      const result = await signInWithPhoneNumber(auth, phoneNumber, window.recaptchaVerifier);
      setConfirmationResult(result);
  }, [auth]);

  const verifyOtp = useCallback(async (otp: string) => {
      if (!confirmationResult) throw new Error("Please request an OTP first.");
      return await confirmationResult.confirm(otp);
  }, [confirmationResult]);


  const logOut = useCallback(async () => {
    if (!auth) throw new Error("Authentication service is not ready.");
    return await signOut(auth);
  }, [auth]);

  return {
    user,
    isAdmin,
    isLoading,
    auth,
    createUserWithEmail,
    signInWithEmail,
    signInWithGoogle,
    signInWithPhone,
    verifyOtp,
    logOut,
  };
};

// Extend Window interface for RecaptchaVerifier
declare global {
  interface Window {
    recaptchaVerifier?: RecaptchaVerifier;
  }
}

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  isLoading: boolean;
  auth: Auth | null;
  createUserWithEmail: (email: string, pass: string) => Promise<any>;
  signInWithEmail: (email: string, pass: string) => Promise<any>;
  signInWithGoogle: () => Promise<void>;
  signInWithPhone: (phoneNumber: string) => Promise<void>;
  verifyOtp: (otp: string) => Promise<any>;
  logOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAdmin: false,
  isLoading: true,
  auth: null,
  createUserWithEmail: async () => { throw new Error("Auth not initialized"); },
  signInWithEmail: async () => { throw new Error("Auth not initialized"); },
  signInWithGoogle: async () => { throw new Error("Auth not initialized"); },
  signInWithPhone: async () => { throw new Error("Auth not initialized"); },
  verifyOtp: async () => { throw new Error("Auth not initialized"); },
  logOut: async () => { throw new Error("Auth not initialized"); },
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const authData = useFirebaseAuth();
  const router = useRouter();
  
  const handleLogout = async () => {
      try {
        await authData.logOut();
        router.push('/');
      } catch (error) {
        console.error("Error signing out:", error);
      }
  };
  
  const contextValue = {
      ...authData,
      logOut: handleLogout,
  };

  return (
    <AuthContext.Provider value={contextValue}>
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
