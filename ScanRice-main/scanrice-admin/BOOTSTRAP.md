Bootstrapping ScanRice Admin local dev (client-only Firestore)

This project can run purely client-side against Firestore. All admin reads/writes are performed by the client SDK and governed by your Firestore rules.

1) Install deps

npm install

2) Create a head admin document

The app expects admin accounts to exist as documents under the `admins` collection in Firestore. Create a head admin one of these ways:

- Using the Firebase Console: open Firestore, create a document under `admins/{uid}` where `uid` is the Firebase Auth user's UID, and set `role: "head"` and `email`.
- Or use the Firebase Admin SDK or a script if you prefer (not required for client-only testing).

3) Start dev server

npm run dev

4) Sign in

Sign in with the Firebase Auth account whose UID you set as a head admin. The app will read `admins/{uid}` client-side and allow access if role is `head` or `admin`.

Notes
- The app now subscribes to the `admins` collection directly with `onSnapshot` for real-time updates.
- To add/edit/delete admins, use the Admins tab in the UI (it writes to Firestore directly). Remember that Firestore security rules still apply.
- Do not expose service account credentials in the client. Server-side admin SDK calls are removed in this client-only configuration.

Security reminder
- Keep production Firestore rules strict and review read/write access before deploying.
