import { initializeApp, getApps, getApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

async function run() {
  console.log("=== Testing Default Firestore Admin SDK ===");
  try {
    let adminApp;
    if (getApps().length === 0) {
      adminApp = initializeApp();
    } else {
      adminApp = getApp();
    }
    const db = getFirestore();
    console.log("Initialized default getFirestore. Fetching doc test/connection...");
    
    const docRef = db.doc("test/connection");
    const docSnap = await docRef.get();
    console.log("SUCCESS! Read completed. Document exists:", docSnap.exists);
    if (docSnap.exists) {
      console.log("Document data:", docSnap.data());
    }
  } catch (err: any) {
    console.error("Default SDK Test Failed:", err);
  }
}

run();
