import { initializeApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore, doc, getDocFromServer } from "firebase/firestore";

export let auth: Auth;
export let db: Firestore;

export async function initializeDynamicFirebase() {
  try {
    const response = await fetch("/api/config/firebase");
    if (!response.ok) {
      throw new Error(`Failed to load Firebase config from server: ${response.statusText}`);
    }
    const config = await response.json();
    
    const app = initializeApp(config);
    auth = getAuth(app);
    db = getFirestore(app, config.databaseId);
    
    console.log("Firebase dynamically initialized with project ID:", config.projectId);
    
    // Validate Connection
    testConnection();
  } catch (err) {
    console.error("Critical error during dynamic Firebase initialization:", err);
    throw err;
  }
}

// Validate Connection to Firestore as per requirements
async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
    console.log("Firestore connection verified.");
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration. Client is offline.");
    } else {
      console.log("Initial Firestore check completed.");
    }
  }
}
