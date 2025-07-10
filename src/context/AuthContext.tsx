
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { onAuthStateChanged, signInWithRedirect, getRedirectResult, GoogleAuthProvider, signOut, type User, getAuth, initializeAuth, indexedDBLocalPersistence, type Auth } from 'firebase/auth';
import { app } from '@/lib/firebase';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  isLoading: boolean;
  signInWithGoogle: (() => Promise<void>) | null;
  logOut: (() => Promise<void>) | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [auth, setAuth] = useState<Auth | null>(null);
  const [signInWithGoogle, setSignInWithGoogle] = useState<(() => Promise<void>) | null>(null);
  const [logOut, setLogOut] = useState<(() => Promise<void>) | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (app) {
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
  }, []);

  useEffect(() => {
    if (!auth) {
      return;
    }
    
    // Set up the sign-in and sign-out functions once auth is ready
    setSignInWithGoogle(() => async () => {
        const provider = new GoogleAuthProvider();
        try {
            await signInWithRedirect(auth, provider);
        } catch (error) {
            console.error("Error during sign in with redirect:", error);
            throw error;
        }
    });

    setLogOut(() => async () => {
        try {
            await signOut(auth);
            router.push('/');
        } catch (error) {
            console.error("Error signing out:", error);
        }
    });

    // Check for redirect result on app load
    getRedirectResult(auth)
      .then(async (result) => {
        if (result) {
          // User signed in successfully.
          // The onAuthStateChanged listener below will handle updating the state.
        }
      })
      .catch((error) => {
        console.error("Error getting redirect result:", error);
      })
      .finally(() => {
          // The onAuthStateChanged listener will handle the final loading state
      });

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setIsLoading(true);
      if (currentUser) {
        setUser(currentUser);
        try {
            const tokenResult = await currentUser.getIdTokenResult();
            setIsAdmin(!!tokenResult.claims.admin);
        } catch (error) {
            console.error("Error getting user token:", error);
            setIsAdmin(false); // Default to not admin on error
        }
      } else {
        setUser(null);
        setIsAdmin(false);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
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
