
// A simple script to set the first admin user via the command line.
// Usage: node scripts/set-admin.js <uid>

const admin = require('firebase-admin');

// IMPORTANT: Download your service account key from the Firebase Console
// and save it as 'serviceAccountKey.json' in the root of your project.
// This file is gitignored, so it won't be checked into source control.
let serviceAccount;
try {
  serviceAccount = require('../serviceAccountKey.json');
} catch (error) {
    console.error('\n❌ Error: Could not find serviceAccountKey.json.');
    console.error('Please download your service account key from the Firebase Console,');
    console.error("rename it to 'serviceAccountKey.json', and place it in the project's root directory.\n");
    process.exit(1);
}


const uid = process.argv[2];

if (!uid) {
  console.error('\n❌ Error: Please provide a User UID as a command-line argument.');
  console.log('Usage: node scripts/set-admin.js <uid>\n');
  process.exit(1);
}

try {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
} catch (error) {
    if (error.code !== 'app/duplicate-app') {
        console.error('Firebase Admin initialization error:', error);
        process.exit(1);
    }
}


const auth = admin.auth();

console.log(`\nAttempting to set admin claim for UID: ${uid}`);

auth.setCustomUserClaims(uid, { admin: true })
  .then(() => {
    console.log(`\n✅ Success! User ${uid} has been granted admin privileges.`);
    console.log('Please sign out and sign back in to the application for the changes to take effect.\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Error setting custom user claims:', error.message);
    process.exit(1);
  });
