
import * as admin from "firebase-admin";
import * as functions from "firebase-functions";
import * as cors from "cors";

admin.initializeApp();
const db = admin.firestore();

// Use a simpler, more permissive CORS configuration that handles preflight requests.
const corsHandler = cors({ origin: true });

// V2 Imports for Firebase Functions
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onRequest } from "firebase-functions/v2/https";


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

// V2 HTTPS Request function to set the first admin user.
export const setupInitialAdmin = onRequest(async (req, res) => {
    // This will handle the CORS preflight request and send the appropriate headers.
    corsHandler(req, res, async () => {
        if (req.method !== 'POST') {
            res.status(405).send('Method Not Allowed');
            return;
        }

        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json({ error: { message: "Unauthenticated. No auth token provided." } });
            return;
        }

        const idToken = authHeader.split('Bearer ')[1];
        let decodedToken;
        try {
            decodedToken = await admin.auth().verifyIdToken(idToken);
        } catch (error) {
            console.error("Error verifying ID token:", error);
            res.status(401).json({ error: { message: "Unauthenticated. Invalid token." } });
            return;
        }

        const callingUid = decodedToken.uid;
        const auth = admin.auth();

        try {
            const listUsersResult = await auth.listUsers(1000);
            const existingAdmin = listUsersResult.users.find(
                (user) => !!user.customClaims?.admin,
            );

            if (existingAdmin) {
                if (existingAdmin.uid !== callingUid) {
                     res.status(403).json({ error: { message: "An admin user already exists." } });
                     return;
                } else {
                     res.status(200).json({ data: { success: true, message: "You are already an admin." } });
                     return;
                }
            }
            
            await auth.setCustomUserClaims(callingUid, { admin: true });
            
            res.status(200).json({
                data: { success: true, message: "Success! You are now an admin. Please sign out and sign back in for the changes to take effect." }
            });
        } catch (error) {
            console.error("Error setting up initial admin:", error);
            res.status(500).json({ error: { message: "An unexpected error occurred." } });
        }
    });
});
