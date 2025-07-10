
import { type FirebaseApp, getApps, initializeApp } from "firebase/app";
import { type Auth, getAuth } from "firebase/auth";
import { type Firestore, getFirestore } from "firebase/firestore";
import { type Messaging, getMessaging, isSupported } from "firebase/messaging";

export const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

function initializeFirebaseServices() {
    const isConfigValid = firebaseConfig.apiKey && firebaseConfig.projectId;

    if (!isConfigValid) {
        console.warn("Firebase config is incomplete. Firebase features will be disabled.");
        return { app: null, auth: null, db: null, messaging: null };
    }

    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    const auth = getAuth(app);
    const db = getFirestore(app);
    let messaging: Messaging | null = null;

    if (typeof window !== 'undefined') {
        isSupported().then(supported => {
            if (supported) {
                messaging = getMessaging(app);
            }
        });
    }

    return { app, auth, db, messaging };
}

export async function getFcmToken(): Promise<string | null> {
    const { messaging } = initializeFirebaseServices();
    if (typeof window === 'undefined' || !messaging) {
        console.warn("Firebase Messaging is not supported or not initialized.");
        return null;
    }
    
    try {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
            const { getToken } = await import("firebase/messaging");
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


// Export a function that initializes services and returns them.
// This ensures we can control when and where initialization happens.
export const getFirebaseServices = () => {
    return initializeFirebaseServices();
};
