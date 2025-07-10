
// This script is now deprecated.
// The new method for setting the initial admin is to deploy the `setupInitialAdmin`
// Cloud Function and then, from the app's UI, have the intended user click the
// "Become First Admin" button on the /admin page when they are not an admin.
// This is a more secure flow that does not require handling service account keys
// on your local machine.

console.log("\nThis script is deprecated.\n");
console.log("Please use the 'Become First Admin' button on the /admin page in the deployed app.");
console.log("For more details, see the comments in scripts/set-admin.js and functions/src/index.ts.\n");

process.exit(0);
