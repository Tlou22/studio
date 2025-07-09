
import admin from 'firebase-admin';

// This check prevents re-initializing the app in hot-reload environments
if (!admin.apps.length) {
  try {
    admin.initializeApp({
      // Uses Application Default Credentials
      // This is the standard for server-side Firebase in a Google Cloud environment
      credential: admin.credential.applicationDefault(),
    });
  } catch (error) {
    console.log('Firebase admin initialization error', error);
  }
}

export default admin;
