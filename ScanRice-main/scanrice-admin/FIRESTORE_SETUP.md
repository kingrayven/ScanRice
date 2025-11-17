Firestore setup and testing for ScanRice Admin

This guide walks you through updating Firestore rules and creating admin documents so the client app can authenticate and access collections without `Missing or insufficient permissions` errors.

1) Quick safety note
- NEVER deploy permissive rules (allow read, write: if true) to production.
- Use the rules below for development/testing, then tighten them for production.

2) Temporary permissive rules (for quick diagnosis)
- Use these only to confirm the problem is rules-related.

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}

- Publish the rules in Firebase Console → Firestore Database → Rules.
- If the app stops throwing `Missing or insufficient permissions` after this, proceed to step 3.

3) Recommended rules for this project (per-collection)
- There is a `firestore.rules` file in the repo with collection-specific rules and helper functions.
- The rules allow:
  - Admins doc: read own doc; head admins can create/update/delete others
  - Diseases: authenticated users read/write
  - Announcements: reads for auth users, writes for admins
  - PlantingInfo & Solutions: authenticated users read/write
  - Feedback: anyone authenticated can create feedback; only admins can read/update/delete

4) Create admin documents in Firestore
- Your app expects an `admins` document with the same ID as the Firebase Auth UID.
- To create one:
  - Sign in as the admin account in your app (or find its UID in Firebase Auth users list).
  - In Firebase Console → Firestore → Data, create a document under `admins` with ID equal to the user's UID.
  - Example document fields:
    - `email`: "admin@example.com"
    - `role`: "head" (or "admin")

5) Testing checklist
- Restart your dev server (so `lib/firebase.ts` change for storage bucket is picked up).
- Sign in using the admin account from step 4.
- Use the app functionality (navigate to Admins, Diseases etc.) and check DevTools Console for errors.
- If you still see permission errors:
  - Double-check the UID in Firebase Auth and the admin document ID match exactly.
  - Turn on temporary permissive rules to see if errors disappear.

6) Production recommendations
- Use custom claims or an admin backend (Cloud Function) to create admin accounts and set roles.
- Avoid letting client code create admin documents.
- Tighten rules to only allow specific actions by users with the expected role.

7) Helpful commands (optional)
- There's no repository script to create admin docs; you can create them via Firebase Console or write a Node script using the Admin SDK (requires service account credentials). If you want that helper script, tell me and I can add it.

If you'd like, I can:
- Add a small debug component to the app to display the signed-in user UID and the existence of the `admins/{uid}` doc.
- Provide a Node script using `firebase-admin` that creates admin docs from a list of UIDs/emails (you'll supply a service account JSON).
- Harden the rules further to use custom claims and show how to set them.
