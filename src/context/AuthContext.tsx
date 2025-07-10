
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { onAuthStateChanged, signInAnonymously, linkWithRedirect, getRedirectResult, GoogleAuthProvider, signOut, type User, type Auth } from 'firebase/auth';
import { auth } from '@/lib/firebase'; // Import the pre-initialized auth
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  isLoading: boolean;
  signInWithGoogle: (() => Promise<void>) | null;
  logOut: (() => Promise<void>) | null;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAdmin: false,
  isLoading: true,
  signInWithGoogle: null,
  logOut: null,
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const signInWithGoogle = useCallback(async () => {
    if (!auth || !auth.currentUser) {
      console.error("Auth service or current user not available for linking.");
      return;
    };
    const provider = new GoogleAuthProvider();
    try {
      // Use linkWithRedirect on the current anonymous user
      await linkWithRedirect(auth.currentUser, provider);
    } catch (error) {
      console.error("Error during link with redirect:", error);
      throw error;
    }
  }, []);

  const logOut = useCallback(async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      // After signing out, a new anonymous user will be created by the onAuthStateChanged listener
      router.push('/');
    } catch (error) {
      console.error("Error signing out:", error);
    }
  }, [router]);

  useEffect(() => {
    if (!auth) {
      setIsLoading(false);
      console.error("Auth service is not available.");
      return;
    }

    // This handles the result of the redirect operation.
    getRedirectResult(auth)
      .then((result) => {
        if (result) {
          // User has successfully signed in or linked their account.
          // The onAuthStateChanged listener below will handle the user object update.
          console.log("Redirect result processed successfully for user:", result.user.uid);
        }
        // If result is null, it means this is a normal page load, not a return from redirect.
      })
      .catch((error) => {
        console.error("Error getting redirect result:", error);
      })
      .finally(() => {
        // Now, set up the auth state listener. This will run on initial load and after the redirect.
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
          if (currentUser) {
            // A user is signed in.
            setUser(currentUser);
            if (!currentUser.isAnonymous) {
              // It's a permanent user (e.g., linked with Google). Check for admin claims.
              try {
                  const tokenResult = await currentUser.getIdTokenResult();
                  setIsAdmin(!!tokenResult.claims.admin);
              } catch (error) {
                  console.error("Error getting user token:", error);
                  setIsAdmin(false);
              }
            } else {
              // It's an anonymous user, so they are not an admin.
              setIsAdmin(false);
            }
          } else {
            // No user is signed in, which means we should create a new anonymous session.
            signInAnonymously(auth).catch((error) => {
              console.error("Anonymous sign-in failed:", error);
            });
            // The user object will be set in the next onAuthStateChanged cycle.
            setUser(null);
            setIsAdmin(false);
          }
          setIsLoading(false);
        });
        
        return () => unsubscribe();
      });

  }, []);

  const value = {
    user,
    isAdmin,
    isLoading,
    signInWithGoogle: auth ? signInWithGoogle : null,
    logOut: auth ? logOut : null,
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
