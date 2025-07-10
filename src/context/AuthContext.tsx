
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
import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { firebaseConfig } from '@/lib/firebase';
import { useRouter } from 'next/navigation';

// A hook to manage the core Firebase authentication state and logic.
// This is kept separate from the context provider to ensure clean initialization.
const useFirebaseAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [auth, setAuth] = useState<Auth | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') {
      setIsLoading(false);
      return;
    }

    if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
        console.error("[Auth] Firebase config is missing, Auth features will be disabled.");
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

  const logOut = useCallback(async () => {
    if (!auth) throw new Error("Authentication service is not ready.");
    return await signOut(auth);
  }, [auth]);

  return {
    user,
    isAdmin,
    isLoading,
    auth, // Pass the initialized auth object
    createUserWithEmail,
    signInWithEmail,
    logOut,
  };
};


// The context definition remains the same.
interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  isLoading: boolean;
  auth: Auth | null;
  createUserWithEmail: (email: string, pass: string) => Promise<any>;
  signInWithEmail: (email: string, pass: string) => Promise<any>;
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

// The provider now uses the hook and provides its return value.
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
