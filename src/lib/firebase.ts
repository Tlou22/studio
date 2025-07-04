
'use client';

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, signInAnonymously, type Auth, type User, onAuthStateChanged } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

function initializeFirebase() {
  if (typeof window === 'undefined') return;

  const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
  };

  // If the config is incomplete, we can't initialize Firebase.
  // The components that rely on Firebase will show a disabled state.
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    return;
  }

  try {
    if (getApps().length === 0) {
      app = initializeApp(firebaseConfig);
    } else {
      app = getApps()[0];
    }
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (err) {
    console.error("❌ Firebase init failed:", err);
  }
}

initializeFirebase();

export function getAuthenticatedUser(): Promise<User> {
    if (!auth) {
        return Promise.reject(new Error("Firebase has not been initialized. Cannot authenticate."));
    }

    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            unsubscribe();
            reject(new Error("Authentication timed out. Please check your network connection and try again."));
        }, 10000); // 10-second timeout

        const unsubscribe = onAuthStateChanged(auth, 
            (user) => {
                unsubscribe();
                clearTimeout(timeout);
                if (user) {
                    resolve(user);
                } else {
                    signInAnonymously(auth)
                        .then(userCredential => resolve(userCredential.user))
                        .catch(error => {
                            console.error("Anonymous sign-in failed:", error);
                            reject(new Error("Could not authenticate user."));
                        });
                }
            },
            (error) => {
                unsubscribe();
                clearTimeout(timeout);
                console.error("Auth state listener error:", error);
                reject(new Error("An error occurred during authentication."));
            }
        );
    });
}

export { app, auth, db };
