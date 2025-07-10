
import * as admin from "firebase-admin";
import * as functions from "firebase-functions";

admin.initializeApp();
const db = admin.firestore();

// V2 Imports for Firebase Functions
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onUserCreate } from "firebase-functions/v2/identity";

// This function assigns the 'admin' custom claim to the very first user who signs up.
// This is a simple way to bootstrap the first administrator.
export const setInitialAdmin = onUserCreate(async (event) => {
    const user = event.data;
    
    try {
        // Check how many users exist.
        const userList = await admin.auth().listUsers(1);

        if (userList.users.length === 1) {
            // This is the first user, make them an admin.
            await admin.auth().setCustomUserClaims(user.uid, { admin: true });
            console.log(`Successfully made ${user.email} (${user.uid}) an admin.`);
        }
    } catch (error) {
        console.error("Error in setInitialAdmin function:", error);
    }
});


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
