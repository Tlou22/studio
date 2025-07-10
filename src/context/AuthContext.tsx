
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { 
  onAuthStateChanged, 
  signOut, 
  type User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  getAuth,
  type Auth
} from 'firebase/auth';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { firebaseConfig } from '@/lib/firebase';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  isLoading: boolean;
  auth: Auth | null;
  createUserWithEmail: (email: string, pass: string) => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  logOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAdmin: false,
  isLoading: true,
  auth: null,
  createUserWithEmail: async () => { throw new Error("Auth not initialized"); },
  signInWithEmail: async () => { throw new Error("Auth not initialized"); },
  logOut: async () => { throw new Error("Auth not initialized"); },
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [auth, setAuth] = useState<Auth | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== 'undefined') {
        // This effect runs only on the client side, ensuring Firebase is initialized in the browser.
        if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
            console.error("[DEBUG] Firebase config is missing, Auth features will be disabled.");
            setIsLoading(false);
            return;
        }

        const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
        const authInstance = getAuth(app); 
        setAuth(authInstance);

        const unsubscribe = onAuthStateChanged(authInstance, async (currentUser) => {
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
    }
  }, []);

  const createUserWithEmail = useCallback(async (email: string, pass: string) => {
    console.log("[DEBUG] Attempting to call createUserWithEmail. Is auth object valid?", auth);
    if (!auth) {
        console.error("[DEBUG] Auth service is not configured at time of call.");
        throw new Error("Auth service is not configured.");
    }
    await createUserWithEmailAndPassword(auth, email, pass);
  }, [auth]);

  const signInWithEmail = useCallback(async (email: string, pass: string) => {
    console.log("[DEBUG] Attempting to call signInWithEmail. Is auth object valid?", auth);
    if (!auth) {
        console.error("[DEBUG] Auth service is not configured at time of call.");
        throw new Error("Auth service is not configured.");
    }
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
  }, [auth, router]);

  const value = {
    user,
    isAdmin,
    isLoading,
    auth,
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
