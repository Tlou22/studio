
import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth, initializeAuth, indexedDBLocalPersistence } from "firebase/auth";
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
let auth: Auth | null = null;
let db: Firestore | null = null;
let messaging: Messaging | null = null;

// Initialize Firebase on both server and client, but guard client-only features.
if (firebaseConfig.apiKey && firebaseConfig.projectId) {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  
  // Auth is initialized here, once per application load.
  // This prevents the "already-initialized" error from occurring in components.
  try {
    auth = initializeAuth(app, {
      // This persistence is necessary for the APK/WebView environment.
      persistence: indexedDBLocalPersistence
    });
  } catch (error) {
    if ((error as any).code === 'auth/already-initialized') {
      // If auth is already initialized, just get the instance.
      // This can happen in environments with hot-reloading.
      auth = getAuth(app);
    } else {
      console.error("Firebase Auth initialization error:", error);
    }
  }

  db = getFirestore(app);
  
  if (typeof window !== 'undefined') {
      isSupported().then(supported => {
          if (supported) {
              messaging = getMessaging(app!);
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
    
    // Check for messaging support and user authentication.
    if (!messaging || !auth?.currentUser) {
        console.warn("Firebase Messaging is not supported, not initialized, or user is not authenticated.");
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

export { app, auth, db };
