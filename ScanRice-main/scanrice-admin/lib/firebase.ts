// src/lib/firebase.ts
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getFunctions } from "firebase/functions"; // Import getFunctions

const firebaseConfig = {
  apiKey: "AIzaSyCR7A9tgFAnS0Nv62GzZ8ar1WZElxpdMDU",
  authDomain: "scanrice-e1be3.firebaseapp.com",
  databaseURL: "https://scanrice-e1be3-default-rtdb.firebaseio.com",
  projectId: "scanrice-e1be3",
  storageBucket: "scanrice-e1be3.firebasestorage.app",
  messagingSenderId: "511346630651",
  appId: "1:511346630651:web:7df2854c3a89c80414355e",
  measurementId: "G-M1JH3W24P8"
};

// Prevent re-initializing during HMR
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const firestore = getFirestore(app);
export const db = firestore; // Alias for convenience
export const storage = getStorage(app);

// Initialize Functions with the correct region where your function is deployed.
export const functions = getFunctions(app, 'asia-southeast1');

export default app;

// Small runtime debug helper for client diagnostics
export function firebaseDebugInfo() {
  return {
    projectId: firebaseConfig.projectId,
    authDomain: firebaseConfig.authDomain,
    storageBucket: firebaseConfig.storageBucket,
    appId: firebaseConfig.appId,
  };
}