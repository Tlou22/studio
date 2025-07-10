
import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getMessaging, getToken, isSupported, type Messaging } from "firebase/messaging";
import { getAuth, initializeAuth, indexedDBLocalPersistence, type Auth } from 'firebase/auth';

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
let auth: Auth | null = null;

if (firebaseConfig.apiKey && firebaseConfig.projectId) {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  db = getFirestore(app);
  
  if (typeof window !== 'undefined') {
    isSupported().then(supported => {
        if (supported && app) {
            messaging = getMessaging(app);
        }
    });
    // Initialize auth on the client
    try {
      auth = getAuth(app);
    } catch(e) {
      if (app) {
        auth = initializeAuth(app, {
            persistence: indexedDBLocalPersistence
        });
      }
    }
  }
} else {
    console.warn("Firebase config is incomplete. Firebase features will be disabled.");
}

export async function getFcmToken(): Promise<string | null> {
    if (typeof window === 'undefined' || !messaging) {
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

export { app, db, auth };
