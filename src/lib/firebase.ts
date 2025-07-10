
import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, initializeAuth, indexedDBLocalPersistence, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from "firebase/firestore";
import { getMessaging, isSupported, type Messaging } from "firebase/messaging";

const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

let app: FirebaseApp;
let auth: Auth;
let db: Firestore | null = null;
let messaging: Messaging | null = null;

if (firebaseConfig.apiKey && firebaseConfig.projectId) {
  if (getApps().length === 0) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApps()[0];
  }
  
  db = getFirestore(app);

  if (typeof window !== 'undefined') {
    // This is the key change: initialize auth with persistence,
    // catching the error if it's already initialized.
    try {
        auth = initializeAuth(app, {
          persistence: indexedDBLocalPersistence
        });
    } catch (e) {
        auth = getAuth(app);
    }
    
    isSupported().then(supported => {
      if (supported && app) {
        messaging = getMessaging(app);
      }
    });

  } else {
    // For server-side rendering, use getAuth without persistence.
    auth = getAuth(app);
  }

} else {
    console.warn("Firebase config is incomplete. Firebase features will be disabled.");
    // @ts-ignore
    auth = null;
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
