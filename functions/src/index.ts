
import * as admin from "firebase-admin";
admin.initializeApp();
const db = admin.firestore();

// V2 Imports for Firebase Functions
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";

// This function triggers whenever a new document is created in the
// communityFares collection.
export const sendFareAlerts = onDocumentCreated("communityFares/{fareId}", async (event) => {
    const snapshot = event.data;
    if (!snapshot) {
      console.log("No data associated with the event");
      return;
    }
    const newFare = snapshot.data();

    if (!newFare || !newFare.from || !newFare.to) {
      console.log("New fare document is missing data. Exiting.");
      return;
    }

    const from = newFare.from.toLowerCase();
    const to = newFare.to.toLowerCase();
    const fareAmount = newFare.fare;
    // You might want to pass this in or determine it dynamically
    const currencySymbol = "R";

    // Find all users subscribed to this route.
    const subscriptionsSnapshot = await db
      .collection("subscriptions")
      .where("from", "==", from)
      .where("to", "==", to)
      .get();

    if (subscriptionsSnapshot.empty) {
      console.log(`No subscribers found for route: ${from} to ${to}`);
      return;
    }

    const tokens: string[] = [];
    subscriptionsSnapshot.forEach((doc) => {
      const sub = doc.data();
      if (sub.fcmToken) {
        tokens.push(sub.fcmToken);
      }
    });

    if (tokens.length === 0) {
      console.log("Subscribers found, but they have no notification tokens.");
      return;
    }

    // Construct the notification message.
    const fareBody =
      `A new fare of ${currencySymbol}${fareAmount.toFixed(2)} was ` +
      `just reported for the ${newFare.from} to ${newFare.to} route.`;
    const payload = {
      notification: {
        title: "New Fare Alert! 🚌",
        body: fareBody,
        icon: "/assets/logo.png",
        click_action: "/community",
      },
    };

    console.log(`Sending notification to ${tokens.length} device(s).`);

    // sendToDevice can handle up to 1000 tokens at once.
    const response = await admin.messaging().sendToDevice(tokens, payload);

    // Optional: Clean up tokens that are no longer valid.
    response.results.forEach((result, index) => {
      const error = result.error;
      if (error) {
        console.error(
          "Failure sending notification to",
          tokens[index],
          error,
        );
        // Here you might want to remove the invalid token from your database.
      }
    });
});

// V2 Callable Function to set the first admin user.
export const setupInitialAdmin = onCall(
  { 
    cors: [
        'https://www.taxiwav.co.za', 
        'https://taxiwav.co.za', // non-www
        'https://9003-firebase-studio-1751435922144.cluster-c23mj7ubf5fxwq6nrbev4ugaxa.cloudworkstations.dev' // Studio dev domain
    ] 
  }, 
  async (request) => {
    // Check if user is authenticated
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "You must be logged in to call this function.",
      );
    }

    const callingUid = request.auth.uid;
    const auth = admin.auth();

    try {
      // Check if any admin user already exists.
      const listUsersResult = await auth.listUsers(1000); // Check up to 1000 users
      const existingAdmin = listUsersResult.users.find(
        (user) => !!user.customClaims?.admin,
      );

      if (existingAdmin) {
        // An admin already exists. If it's not the caller, deny.
        // Allow re-running for the same admin to be safe.
        if (existingAdmin.uid !== callingUid) {
          throw new HttpsError(
            "permission-denied",
            "An admin user already exists.",
          );
        } else {
           return { message: "You are already an admin." };
        }
      }

      // No admin exists, so set the caller as the first admin.
      await auth.setCustomUserClaims(callingUid, { admin: true });
      
      return {
        message: "Success! You are now an admin. Please sign out and sign back in for the changes to take effect.",
      };
    } catch (error) {
      console.error("Error setting up initial admin:", error);
      if (error instanceof HttpsError) {
        throw error;
      }
      throw new HttpsError(
        "internal",
        "An unexpected error occurred.",
      );
    }
  }
);
