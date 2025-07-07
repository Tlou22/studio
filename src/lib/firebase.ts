
'use client';

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged, type Auth, type User } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getMessaging, getToken, isSupported, type Messaging } from "firebase/messaging";

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let messaging: Messaging | null = null;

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
    // Initialize messaging only if the browser supports it
    isSupported().then(supported => {
        if (supported) {
            messaging = getMessaging(app!);
        }
    });
  } catch (err) {
    console.error("❌ Firebase init failed:", err);
  }
}

initializeFirebase();

export function getAuthenticatedUser(): Promise<User> {
  if (!auth) {
    return Promise.reject(new Error("Firebase Auth is not initialized."));
  }
  
  return new Promise((resolve, reject) => {
    if (auth.currentUser) {
      return resolve(auth.currentUser);
    }
    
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

export async function getFcmToken(): Promise<string | null> {
    if (!messaging) {
        console.warn("Firebase Messaging is not supported or not initialized.");
        return null;
    }
    try {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
            const token = await getToken(messaging, { 
                // IMPORTANT: Replace this with your VAPID key from the Firebase Console
                // Go to Project Settings -> Cloud Messaging -> Web configuration -> Web Push certificates
                vapidKey: 'YOUR_VAPID_KEY_FROM_FIREBASE_CONSOLE' 
            });
            return token;
        } else {
            console.log('Notification permission was not granted.');
            return null;
        }
    } catch (error) {
        console.error('An error occurred while retrieving FCM token. ', error);
        return null;
    }
}


export { app, auth, db };
