
import admin from 'firebase-admin';

// This check prevents re-initializing the app in hot-reload environments
if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    });
  } catch (error) {
    console.log('Firebase admin initialization error', error);
  }
}

export default admin;
