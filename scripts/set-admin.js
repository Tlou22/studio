/*
This script is used to set the initial admin user for your application.
Since there's no UI for this, you must run this script from your local
machine after deploying the `setInitialAdmin` cloud function.

Prerequisites:
1. You must have the Firebase CLI installed (`npm install -g firebase-tools`).
2. You must be logged into Firebase (`firebase login`).
3. Your project must be configured with your Firebase project ID (`firebase use <your-project-id>`).
4. The user you want to make an admin must have already signed into the app at least once.

How to run:
1. Make sure you've deployed your functions: `firebase deploy --only functions`
2. Run this script from your project root: `node scripts/set-admin.js your-admin-email@example.com`

Replace `your-admin-email@example.com` with the email of the user you
want to grant admin privileges to.
*/

const admin = require('firebase-admin');
const { getFunctions, httpsCallable } = require('firebase-admin/functions');

// IMPORTANT: Path to your service account key file.
// Download this from your Firebase project settings:
// Project settings > Service accounts > Generate new private key
// SECURITY: Do NOT commit this file to your repository.
const serviceAccount = require('../service-account-key.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  // Add your project ID here
  // projectId: 'your-firebase-project-id',
});

const functions = getFunctions(admin.app());
const setInitialAdmin = httpsCallable(functions, 'setInitialAdmin');

const email = process.argv[2];

if (!email) {
  console.error('Error: Please provide an email address as an argument.');
  console.error('Usage: node scripts/set-admin.js <email>');
  process.exit(1);
}

console.log(`Attempting to make ${email} an admin...`);

setInitialAdmin({ email })
  .then((result) => {
    console.log(result.data.message);
    process.exit(0);
  })
  .catch((error) => {
    console.error('Error calling setInitialAdmin function:', error.message);
    if (error.details) {
      console.error('Details:', error.details);
    }
    process.exit(1);
  });
