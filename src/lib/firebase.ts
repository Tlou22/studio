
import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getMessaging, getToken, isSupported, type Messaging } from "firebase/messaging";

// By removing 'use client', this file can be used on the server for SSR.
// Firebase initialization is now safe for both server and client environments.

const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let messaging: Messaging | null = null;

// Initialize Firebase on both server and client, but guard client-only features.
if (firebaseConfig.apiKey && firebaseConfig.projectId) {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  db = getFirestore(app);
  
  if (typeof window !== 'undefined') {
      isSupported().then(supported => {
          if (supported && app) {
              messaging = getMessaging(app);
          }
      });
  }
} else {
    console.warn("Firebase config is incomplete. Firebase features will be disabled.");
}

export async function getFcmToken(): Promise<string | null> {
    // Guard against being called on the server where window is not defined.
    if (typeof window === 'undefined') {
        return null;
    }
    
    // Check for messaging support.
    if (!messaging) {
        console.warn("Firebase Messaging is not supported or not initialized.");
        return null;
    }
    
    try {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
            const token = await getToken(messaging);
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

// We only export app and db here. Auth will be handled in the context.
export { app, db };
