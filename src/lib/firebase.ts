
import { type FirebaseOptions, initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { isSupported } from "firebase/messaging";
import { getAuth } from "firebase/auth";

export const firebaseConfig: FirebaseOptions = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

// Helper function to get the Firebase app instance, initializing it if needed.
const getFirebaseApp = () => {
    // Check if all required config keys are present
    if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
        console.error("Firebase not configured, cannot get Firebase services.");
        return null;
    }
    return getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
};

export async function getFcmToken(): Promise<string | null> {
    if (typeof window === 'undefined') {
        return null;
    }
    
    const app = getFirebaseApp();
    if (!app) return null;
    
    const isMessagingSupported = await isSupported();
    if (!isMessagingSupported) {
        console.warn("Firebase Messaging is not supported in this browser.");
        return null;
    }

    const { getMessaging, getToken } = await import("firebase/messaging");
    const messaging = getMessaging(app);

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

export function getDb() {
    const app = getFirebaseApp();
    if (!app) return null;
    return getFirestore(app);
}

// Export auth instance for use in other parts of the app
export const auth = getFirebaseApp() ? getAuth(getFirebaseApp()!) : null;
