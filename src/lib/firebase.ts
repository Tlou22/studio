
'use client';

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged, type Auth, type User } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

// A single promise that resolves with the initialized user.
// This prevents multiple sign-in attempts.
let authReadyPromise: Promise<User | null> | null = null;

function initializeFirebase() {
  if (typeof window === 'undefined') {
    return;
  }

  const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
  };
  
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    console.warn("Firebase config is incomplete. Firebase features will be disabled.");
    return;
  }

  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (err) {
    console.error("❌ Firebase init failed:", err);
  }
}

initializeFirebase();

export function getAuthenticatedUser(): Promise<User> {
  if (!auth) {
    return Promise.reject(new Error("Firebase Auth is not initialized."));
  }
  
  // If we already have a user, return them immediately.
  if (auth.currentUser) {
    return Promise.resolve(auth.currentUser);
  }

  // If the promise doesn't exist, create it.
  if (!authReadyPromise) {
    authReadyPromise = new Promise((resolve, reject) => {
      // This listener is called once, immediately, with the current auth state.
      const unsubscribe = onAuthStateChanged(auth, async (user) => {
        unsubscribe(); // Stop listening for future changes.
        if (user) {
          resolve(user);
        } else {
          // If no user, sign in anonymously.
          try {
            const userCredential = await signInAnonymously(auth!);
            resolve(userCredential.user);
          } catch (error) {
            reject(error);
          }
        }
      }, reject); // Pass reject to handle listener errors.
    });
  }

  // Return a new promise that resolves with the user, or throws if the user is null.
  return new Promise((resolve, reject) => {
      authReadyPromise!
        .then(user => {
            if (user) {
                resolve(user);
            } else {
                // This case should ideally not happen with anonymous sign-in
                reject(new Error("Authentication failed: User is null."));
            }
        })
        .catch(reject);
  });
}


export { app, auth, db };
