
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

// A promise that resolves when auth is initialized.
const authReady = new Promise<void>((resolve) => {
  if (!auth) {
    // If auth failed to init, resolve immediately so we don't hang forever.
    resolve();
    return;
  }
  // onAuthStateChanged resolves once after the initial state is known.
  const unsubscribe = onAuthStateChanged(auth, () => {
    unsubscribe();
    resolve();
  });
});


export async function getAuthenticatedUser(): Promise<User> {
  if (!auth) {
    throw new Error("Firebase has not been initialized. Cannot authenticate.");
  }

  // Wait for Firebase Auth to initialize before checking auth.currentUser
  await authReady;

  if (auth.currentUser) {
    return auth.currentUser;
  }

  // If there's no user after initialization, sign one in.
  const userCredential = await signInAnonymously(auth);
  return userCredential.user;
}


export { app, auth, db };

    