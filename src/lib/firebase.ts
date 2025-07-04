
'use client';

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged, type Auth, type User } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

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
  
  if (auth.currentUser) {
    return Promise.resolve(auth.currentUser);
  }

  if (!authReadyPromise) {
    authReadyPromise = new Promise((resolve, reject) => {
      const unsubscribe = onAuthStateChanged(auth, async (user) => {
        unsubscribe();
        if (user) {
          resolve(user);
        } else {
          try {
            const userCredential = await signInAnonymously(auth!);
            resolve(userCredential.user);
          } catch (error) {
            reject(error);
          }
        }
      }, reject);
    });
  }

  return new Promise((resolve, reject) => {
      authReadyPromise!
        .then(user => {
            if (user) {
                resolve(user);
            } else {
                reject(new Error("Authentication failed: User is null."));
            }
        })
        .catch(reject);
  });
}

export { app, auth, db };
