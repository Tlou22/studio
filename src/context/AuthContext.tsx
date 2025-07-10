
'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { onAuthStateChanged, signInWithRedirect, getRedirectResult, GoogleAuthProvider, signOut, type User, getAuth, initializeAuth, indexedDBLocalPersistence, type Auth } from 'firebase/auth';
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
  const router = useRouter();

  const signInWithGoogle = async () => {
    if (!app) return;
    // Get auth instance on demand to ensure it's initialized
    const auth = getAuth(app);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithRedirect(auth, provider);
    } catch (error) {
      console.error("Error during sign in with redirect:", error);
      throw error;
    }
  };

  const logOut = async () => {
    if (!app) return;
    const auth = getAuth(app);
    try {
      await signOut(auth);
      router.push('/');
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  useEffect(() => {
    if (!app) {
        setIsLoading(false);
        return;
    }

    // This setup is for browsers and ensures persistence.
    // For Capacitor/WebView, we need to use indexedDB persistence.
    let auth: Auth;
    try {
        // This will throw if not initialized, which is fine.
        auth = getAuth(app);
    } catch(e) {
        // If it's not initialized, initialize it with the correct persistence for webviews.
        auth = initializeAuth(app, {
            persistence: indexedDBLocalPersistence
        });
    }

    // Handle the result of the redirect after the user signs in and returns to the app.
    getRedirectResult(auth)
      .then((result) => {
        if (result) {
          console.log("Successfully handled redirect result for user:", result.user.displayName);
        }
      })
      .catch((error) => {
        console.error("Error getting redirect result:", error);
      })
      .finally(() => {
        // The onAuthStateChanged listener will set loading to false.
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
