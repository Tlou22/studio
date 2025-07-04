
'use client';

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged, type Auth, type User } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

function initializeFirebase() {
  console.log("Attempting to initialize Firebase...");
  if (typeof window === 'undefined') {
    console.log("Not in a browser environment. Skipping Firebase initialization.");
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
  
  console.log("Firebase config loaded from environment:", {
      apiKey: firebaseConfig.apiKey ? '***' : undefined,
      authDomain: firebaseConfig.authDomain,
      projectId: firebaseConfig.projectId,
      storageBucket: firebaseConfig.storageBucket,
      messagingSenderId: firebaseConfig.messagingSenderId,
      appId: firebaseConfig.appId,
  });


  // If the config is incomplete, we can't initialize Firebase.
  // The components that rely on Firebase will show a disabled state.
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    console.warn("Firebase config is incomplete. Firebase features will be disabled.");
    return;
  }

  try {
    if (getApps().length === 0) {
      console.log("Initializing new Firebase app...");
      app = initializeApp(firebaseConfig);
    } else {
      console.log("Using existing Firebase app.");
      app = getApps()[0];
    }
    auth = getAuth(app);
    db = getFirestore(app);
    console.log("✅ Firebase initialized successfully. Auth and Firestore are available.");
  } catch (err) {
    console.error("❌ Firebase init failed:", err);
  }
}

initializeFirebase();

// A promise that resolves when auth is initialized.
const authReady = new Promise<void>((resolve) => {
  if (!auth) {
    // If auth failed to init, resolve immediately so we don't hang forever.
    console.log("authReady: Auth object not available. Resolving promise immediately.");
    resolve();
    return;
  }
  console.log("authReady: Setting up onAuthStateChanged listener to wait for initialization.");
  // onAuthStateChanged resolves once after the initial state is known.
  const unsubscribe = onAuthStateChanged(auth, (user) => {
    console.log(`authReady: onAuthStateChanged fired. User state: ${user ? user.uid : 'null'}.`);
    unsubscribe();
    resolve();
  });
});


export async function getAuthenticatedUser(): Promise<User> {
  console.log("getAuthenticatedUser: Function called.");
  if (!auth) {
    console.error("getAuthenticatedUser: Firebase has not been initialized. Cannot authenticate.");
    throw new Error("Firebase has not been initialized. Cannot authenticate.");
  }

  // Wait for Firebase Auth to initialize before checking auth.currentUser
  console.log("getAuthenticatedUser: Waiting for authReady promise...");
  await authReady;
  console.log("getAuthenticatedUser: authReady promise resolved.");

  if (auth.currentUser) {
    console.log(`getAuthenticatedUser: Found existing user: ${auth.currentUser.uid}.`);
    return auth.currentUser;
  }

  // If there's no user after initialization, sign one in.
  console.log("getAuthenticatedUser: No current user. Attempting to sign in anonymously...");
  try {
    const userCredential = await signInAnonymously(auth);
    console.log(`getAuthenticatedUser: Anonymous sign-in successful. User UID: ${userCredential.user.uid}`);
    return userCredential.user;
  } catch (error) {
     console.error("getAuthenticatedUser: Error during anonymous sign-in:", error);
     throw error; // Re-throw the error to be caught by the caller.
  }
}


export { app, auth, db };
