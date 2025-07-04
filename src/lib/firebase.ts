
'use client';

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged, type Auth, type User } from "firebase/auth";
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
  return new Promise((resolve, reject) => {
    if (!auth) {
      return reject(new Error("Firebase has not been initialized. Cannot authenticate."));
    }

    // This observer will fire immediately with the current user state
    // and then disconnect. This is the robust way to get the current user,
    // as it handles the case where the SDK is still initializing.
    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        unsubscribe(); // We only need the state once.
        if (user) {
          // If a user (anonymous or otherwise) already exists, resolve with it.
          resolve(user);
        } else {
          // If no user exists, sign in anonymously.
          signInAnonymously(auth)
            .then((userCredential) => {
              resolve(userCredential.user);
            })
            .catch((error) => {
              console.error("Anonymous sign-in failed:", error);
              reject(new Error("Authentication failed. Could not submit fare."));
            });
        }
      },
      // Error handler for the observer itself
      (error) => {
        unsubscribe();
        console.error("Auth state observer error:", error);
        reject(new Error("Could not verify authentication status."));
      }
    );
  });
}


export { app, auth, db };
