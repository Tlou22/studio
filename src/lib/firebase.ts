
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

export function getAuthenticatedUser(): Promise<User> {
    if (!auth) {
        return Promise.reject(new Error("Firebase has not been initialized. Cannot authenticate."));
    }

    // If a user object already exists (either from this session or a previous one),
    // we can resolve the promise with it immediately.
    if (auth.currentUser) {
        return Promise.resolve(auth.currentUser);
    }

    // If auth.currentUser is null, it might be because the user is not signed in,
    // or the auth state is still initializing. In either case, calling signInAnonymously
    // is the most direct way to get a guaranteed user object. It will either sign
    // in a new anonymous user or return the existing one.
    return signInAnonymously(auth)
        .then(userCredential => userCredential.user)
        .catch(error => {
            console.error("Anonymous sign-in failed:", error);
            // Re-throw the error to be caught by the calling function's catch block.
            throw new Error("Could not authenticate user.");
        });
}

export { app, auth, db };
