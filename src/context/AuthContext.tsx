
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

// Keep a module-level reference to auth to prevent re-initialization during HMR
let auth: Auth | null = null;

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // This useEffect will run once on the client and initialize auth
  useEffect(() => {
    if (app && !auth) {
        try {
            // initializeAuth is the correct function for setting persistence
            auth = initializeAuth(app, {
                persistence: indexedDBLocalPersistence
            });
        } catch (error) {
            if ((error as any).code === 'auth/already-initialized') {
                // If it's already initialized (e.g., due to HMR), get the existing instance
                auth = getAuth(app);
            } else {
                console.error("Firebase Auth initialization error:", error);
            }
        }
    }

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
    } else {
        // If Firebase app itself is not initialized.
        setIsLoading(false);
    }
  }, []);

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
  }, []);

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
  }, [router]);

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
