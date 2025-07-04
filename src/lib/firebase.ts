
'use client';

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, signInAnonymously, type Auth, type User } from "firebase/auth";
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

export async function getAuthenticatedUser(): Promise<User> {
    if (!auth) {
        throw new Error("Firebase has not been initialized. Cannot authenticate.");
    }
    
    // If a user is already authenticated, return it.
    if (auth.currentUser) {
        return auth.currentUser;
    }

    // If not, try to sign in anonymously. This will wait for the sign-in to complete.
    try {
        const userCredential = await signInAnonymously(auth);
        return userCredential.user;
    } catch (error) {
        console.error("Anonymous sign-in failed:", error);
        // Throw a new error to avoid exposing internal details.
        throw new Error("Authentication failed. Could not submit fare.");
    }
}

export { app, auth, db };
