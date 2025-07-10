
import { type FirebaseOptions } from "firebase/app";
import { type Messaging, getMessaging, isSupported } from "firebase/messaging";

export const firebaseConfig: FirebaseOptions = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

// Note: App and Auth initialization is now handled within AuthContext.tsx
// to ensure it only runs on the client side.
// Firestore and other services that might be used on the server can be initialized here
// if needed, but client-side specific services should be handled in components.

export async function getFcmToken(): Promise<string | null> {
    if (typeof window === 'undefined') {
        return null;
    }
    
    // Lazy-load getMessaging and getToken to avoid server-side execution
    const { getMessaging } = await import("firebase/messaging");
    const { getApps, getApp } = await import("firebase/app");
    
    const app = getApps().length > 0 ? getApp() : null;
    if (!app) {
        console.warn("Firebase app not initialized for FCM.");
        return null;
    }
    
    const isMessagingSupported = await isSupported();
    if (!isMessagingSupported) {
        console.warn("Firebase Messaging is not supported in this browser.");
        return null;
    }

    const messaging: Messaging = getMessaging(app);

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

// Re-export getFirestore for components that need it, assuming it can be used on the client.
import { getFirestore } from "firebase/firestore";
import { getApps, getApp } from "firebase/app";

export const getDb = () => {
    const app = getApps().length > 0 ? getApp() : null;
    if (!app) {
        console.error("Firebase not initialized, cannot get Firestore instance.");
        return null;
    }
    return getFirestore(app);
}
