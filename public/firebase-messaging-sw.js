
// This service worker is required to show notifications when the app is in the background.

// IMPORTANT: You must copy and paste your Firebase project's configuration into this file.
// You can find it in your Firebase project console:
// Project settings > General > Your apps > Web app > Firebase SDK snippet > Config

const firebaseConfig = {
  apiKey: "PASTE_YOUR_API_KEY_HERE",
  authDomain: "PASTE_YOUR_AUTH_DOMAIN_HERE",
  projectId: "PASTE_YOUR_PROJECT_ID_HERE",
  storageBucket: "PASTE_YOUR_STORAGE_BUCKET_HERE",
  messagingSenderId: "PASTE_YOUR_MESSAGING_SENDER_ID_HERE",
  appId: "PASTE_YOUR_APP_ID_HERE"
};

// If you're using a version of the SDK >= 9.0.0, you should use the modular imports.
// For simplicity in this public file, we'll assume an older import style or a bundler that handles this.
// A more robust solution involves a build step to inject env vars.

try {
  if (firebase.apps.length === 0) {
    firebase.initializeApp(firebaseConfig);
  }
} catch (e) {
  console.error('Firebase initialization error in service worker:', e);
}


try {
  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    console.log('[firebase-messaging-sw.js] Received background message ', payload);

    const notificationTitle = payload.notification.title;
    const notificationOptions = {
      body: payload.notification.body,
      icon: '/assets/logo.png'
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });
} catch(e) {
    console.error("Firebase messaging could not be initialized in service worker:", e);
}
