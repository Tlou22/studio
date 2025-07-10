
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, type User, getAuth, initializeAuth, indexedDBLocalPersistence, type Auth } from 'firebase/auth';
import { app } from '@/lib/firebase'; // Import the initialized app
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
  const [auth, setAuth] = useState<Auth | null>(null); // State to hold the auth instance
  const router = useRouter();

  // This useEffect will run once on the client and initialize auth
  useEffect(() => {
    if (app) {
      // Initialize Auth only once, and store it in state
      try {
        const authInstance = initializeAuth(app, {
          persistence: indexedDBLocalPersistence
        });
        setAuth(authInstance);
      } catch (error) {
        if ((error as any).code === 'auth/already-initialized') {
          setAuth(getAuth(app));
        } else {
          console.error("Firebase Auth initialization error:", error);
          setIsLoading(false);
        }
      }
    } else {
      console.warn("Firebase app not available. Auth features disabled.");
      setIsLoading(false);
    }
  }, []); // Empty dependency array ensures this runs only once on mount

  useEffect(() => {
    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
        setIsLoading(true);
        if (currentUser) {
          setUser(currentUser);
          const tokenResult = await currentUser.getIdTokenResult();
          setIsAdmin(!!tokenResult.claims.admin);
        } else {
          setUser(null);
          setIsAdmin(false);
        }
        setIsLoading(false);
      });
      return () => unsubscribe();
    }
  }, [auth]); // Re-run when auth instance is set

  const signInWithGoogle = useCallback(async () => {
    if (!auth) {
      console.error("Auth not initialized, cannot sign in.");
      return;
    }
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Error during sign in with Google:", error);
      throw error;
    }
  }, [auth]);

  const logOut = useCallback(async () => {
    if (!auth) {
      console.error("Auth not initialized, cannot log out.");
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
