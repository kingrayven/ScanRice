import * as admin from "firebase-admin";

// Use loose any typing to avoid environment typing issues
const adminAny: any = admin as any;

function initAdmin() {
  if (adminAny.apps && adminAny.apps.length) return adminAny.app();

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (serviceAccountJson) {
    const serviceAccount = JSON.parse(serviceAccountJson);
    return adminAny.initializeApp({ credential: adminAny.credential.cert(serviceAccount) });
  }

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return adminAny.initializeApp();
  }

  // Try loading a local service account file at project root (dev convenience).
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const fs = require("fs");
    const path = require("path");
    const localPath = path.resolve(process.cwd(), "firebase-service-account.json");
    if (fs.existsSync(localPath)) {
      const content = fs.readFileSync(localPath, "utf8");
      const serviceAccount = JSON.parse(content);
      return adminAny.initializeApp({ credential: adminAny.credential.cert(serviceAccount) });
    }
  } catch (e) {
    // ignore and fallback to default init which will likely fail with a helpful message
  }

  // For safety in environments without service account configured, initialize a default app (may fail at runtime)
  try {
    return adminAny.initializeApp();
  } catch (e) {
    throw new Error("Firebase Admin initialization failed. Set FIREBASE_SERVICE_ACCOUNT or GOOGLE_APPLICATION_CREDENTIALS.");
  }
}

const adminApp = initAdmin();
const adminAuth = adminApp.auth();
const adminDb = adminApp.firestore();

export { adminApp, adminAuth, adminDb };
