'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { initializeAuth, indexedDBLocalPersistence, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, type User, type Auth } from 'firebase/auth';
import { app } from '@/lib/firebase';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  isLoading: boolean;
  signInWithGoogle: () => Promise<void>;
  logOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [auth, setAuth] = useState<Auth | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (app) {
        const authInstance = initializeAuth(app, { persistence: indexedDBLocalPersistence });
        setAuth(authInstance);
        const unsubscribe = onAuthStateChanged(authInstance, async (user) => {
          setIsLoading(true);
          if (user) {
            setUser(user);
            const tokenResult = await user.getIdTokenResult();
            setIsAdmin(!!tokenResult.claims.admin);
          } else {
            setUser(null);
            setIsAdmin(false);
          }
          setIsLoading(false);
        });

        return () => unsubscribe();
    } else {
        // If firebase app is not initialized, we are not in a loading state.
        setIsLoading(false);
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!auth) {
        console.error("Auth not initialized");
        return;
    }
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) => {
      console.error("Error during sign in with Google:", error);
      throw error;
    }
  }, [auth]);

  const logOut = useCallback(async () => {
    if (!auth) {
        console.error("Auth not initialized");
        return;
    }
    try {
      await signOut(auth);
      router.push('/');
    } catch (error) {
      console.error("Error signing out:", error);
    }
  }, [auth, router]);

  const value = {
    user,
    isAdmin,
    isLoading,
    signInWithGoogle,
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
