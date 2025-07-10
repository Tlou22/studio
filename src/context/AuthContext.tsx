
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { 
  onAuthStateChanged, 
  signOut, 
  type User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  isLoading: boolean;
  createUserWithEmail: (email: string, pass: string) => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  logOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAdmin: false,
  isLoading: true,
  createUserWithEmail: async () => { throw new Error("Auth not initialized"); },
  signInWithEmail: async () => { throw new Error("Auth not initialized"); },
  logOut: async () => { throw new Error("Auth not initialized"); },
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const createUserWithEmail = useCallback(async (email: string, pass: string) => {
    if (!auth) throw new Error("Auth service is not configured.");
    try {
        await createUserWithEmailAndPassword(auth, email, pass);
    } catch(error) {
        console.error("[DEBUG] Error in createUserWithEmailAndPassword:", error);
        throw error;
    }
  }, [auth]);

  const signInWithEmail = useCallback(async (email: string, pass: string) => {
    if (!auth) throw new Error("Auth service is not configured.");
    await signInWithEmailAndPassword(auth, email, pass);
  }, [auth]);

  const logOut = useCallback(async () => {
    if (!auth) {
        console.error("Auth service is not configured.");
        return;
    }
    try {
      await signOut(auth);
      router.push('/');
    } catch (error) {
      console.error("Error signing out:", error);
    }
  }, [router, auth]);

  useEffect(() => {
    if (!auth) {
      console.error("[DEBUG] AuthProvider: Firebase auth object is not available.");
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
  }, [auth]);

  const value = {
    user,
    isAdmin,
    isLoading,
    createUserWithEmail,
    signInWithEmail,
    logOut,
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
