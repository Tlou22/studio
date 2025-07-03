import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, signInAnonymously, type Auth, type User } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

// Initialize Firebase
let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

// Only initialize Firebase if the API key is provided and we are on the client side.
if (firebaseConfig.apiKey && typeof window !== 'undefined' && !firebaseConfig.apiKey.includes('your_')) {
  try {
    if (getApps().length === 0) {
      app = initializeApp(firebaseConfig);
    } else {
      app = getApps()[0];
    }
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (error) {
    console.error("Firebase initialization error:", error);
    // If initialization fails, ensure services are null to prevent further errors.
    app = null;
    auth = null;
    db = null;
  }
} else if (typeof window !== 'undefined') {
  console.error("Firebase configuration is missing or invalid. Features requiring Firebase will be disabled.");
  console.log("Debug Info: NEXT_PUBLIC_FIREBASE_API_KEY is currently:", `"${process.env.NEXT_PUBLIC_FIREBASE_API_KEY}"`);
  console.warn("Please ensure you have a .env.local file in your project's root directory with your actual (not placeholder) NEXT_PUBLIC_FIREBASE_* variables, then restart the development server.");
}

const getAuthenticatedUser = (): Promise<User | null> => {
  return new Promise((resolve, reject) => {
    if (!auth) {
      // If Firebase isn't configured, we can't authenticate.
      // Resolve with null to indicate no user.
      return resolve(null);
    }

    const unsubscribe = auth.onAuthStateChanged(user => {
      unsubscribe();
      if (user) {
        resolve(user);
      } else {
        signInAnonymously(auth)
          .then((userCredential) => resolve(userCredential.user))
          .catch(error => {
            console.error("Firebase anonymous sign-in failed:", error);
            // Don't reject, just resolve with null as we can't get a user.
            resolve(null);
          });
      }
    }, error => {
      console.error("Auth state listener error:", error);
      // It's better to reject here as it's an unexpected error.
      reject(error);
    });
  });
};

export { app, auth, db, getAuthenticatedUser };
