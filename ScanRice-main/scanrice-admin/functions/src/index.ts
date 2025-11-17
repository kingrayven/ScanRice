import * as functions from "firebase-functions/v2";
import * as logger from "firebase-functions/logger";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { FieldValue } from "firebase-admin/firestore";
import { CallableRequest, HttpsError } from "firebase-functions/v2/https";

// Initialize the Firebase Admin SDK
initializeApp();

// Get Auth and Firestore instances
const auth = getAuth();
const db = getFirestore();

// ================
// UPDATE ADMIN PASSWORD
// ================
interface UpdateAdminPasswordRequest {
  uid: string;
  newPassword: string;
}

export const updateAdminPassword = functions.https.onCall({ 
  region: "asia-southeast1",
  cors: true 
}, async (request: CallableRequest<UpdateAdminPasswordRequest>) => {
  logger.info("updateAdminPassword function called", { 
    caller: request.auth?.uid,
    target: request.data.uid 
  });

  if (!request.auth) {
    throw new HttpsError("unauthenticated", "User not authenticated");
  }
  const callerUid = request.auth.uid;
  const targetUid = request.data.uid;
  const newPassword = request.data.newPassword;

  if (!targetUid) {
    throw new HttpsError("invalid-argument", "User UID is required");
  }
  if (!newPassword) {
    throw new HttpsError("invalid-argument", "New password is required");
  }
  if (newPassword.length < 6) {
    throw new HttpsError(
      "invalid-argument",
      "Password must be at least 6 characters long"
    );
  }

  try {
    const callerDoc = await db.doc(`admins/${callerUid}`).get();
    if (!callerDoc.exists) {
      throw new HttpsError("permission-denied", "Caller is not registered as an admin");
    }
    
    const callerData = callerDoc.data();
    
    if (callerData?.role !== "head" && callerUid !== targetUid) {
      throw new HttpsError(
        "permission-denied", 
        "Only head admins can update other admin passwords"
      );
    }

    const targetDoc = await db.doc(`admins/${targetUid}`).get();
    if (!targetDoc.exists) {
      throw new HttpsError("not-found", "The specified user is not an admin");
    }

    await auth.updateUser(targetUid, {
      password: newPassword
    });
    
    logger.info("Password updated successfully", { uid: targetUid });

    await db.doc(`admins/${targetUid}`).update({
      updatedAt: FieldValue.serverTimestamp(),
      passwordLastUpdated: FieldValue.serverTimestamp()
    });

    return { 
      success: true,
      message: "Password updated successfully"
    };

  } catch (error: any) {
    logger.error("Error updating admin password:", error);

    if (error.code === "auth/user-not-found") {
      throw new HttpsError("not-found", "User not found in authentication system");
    }
    if (error.code === "auth/invalid-password") {
      throw new HttpsError(
        "invalid-argument",
        "Invalid password format. Password should be at least 6 characters"
      );
    }

    if (error instanceof HttpsError) {
      throw error;
    }

    throw new HttpsError(
      "internal", 
      error.message || "An unexpected error occurred while updating the password"
    );
  }
});

// ================
// UPDATE ADMIN EMAIL
// ================
interface UpdateAdminEmailRequest {
  uid: string;
  newEmail: string;
}

export const updateAdminEmail = functions.https.onCall({ 
  region: "asia-southeast1",
  cors: true 
}, async (request: CallableRequest<UpdateAdminEmailRequest>) => {
  logger.info("updateAdminEmail function called", { 
    caller: request.auth?.uid,
    target: request.data.uid 
  });

  if (!request.auth) {
    throw new HttpsError("unauthenticated", "User not authenticated");
  }
  const callerUid = request.auth.uid;
  const targetUid = request.data.uid;
  const newEmail = request.data.newEmail;

  if (!targetUid) {
    throw new HttpsError("invalid-argument", "User UID is required");
  }
  if (!newEmail) {
    throw new HttpsError("invalid-argument", "New email is required");
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(newEmail)) {
    throw new HttpsError("invalid-argument", "Invalid email format");
  }

  try {
    const callerDoc = await db.doc(`admins/${callerUid}`).get();
    if (!callerDoc.exists) {
      throw new HttpsError("permission-denied", "Caller is not registered as an admin");
    }
    
    const callerData = callerDoc.data();
    
    if (callerData?.role !== "head" && callerUid !== targetUid) {
      throw new HttpsError(
        "permission-denied", 
        "Only head admins can update other admin emails"
      );
    }

    const targetDoc = await db.doc(`admins/${targetUid}`).get();
    if (!targetDoc.exists) {
      throw new HttpsError("not-found", "The specified user is not an admin");
    }

    await auth.updateUser(targetUid, {
      email: newEmail.trim().toLowerCase()
    });
    
    logger.info("Email updated in Auth successfully", { uid: targetUid });

    await db.doc(`admins/${targetUid}`).update({
      email: newEmail.trim().toLowerCase(),
      updatedAt: FieldValue.serverTimestamp()
    });

    logger.info("Email updated in Firestore successfully", { uid: targetUid });

    return { 
      success: true,
      message: "Email updated successfully"
    };

  } catch (error: any) {
    logger.error("Error updating admin email:", error);

    if (error.code === "auth/user-not-found") {
      throw new HttpsError("not-found", "User not found in authentication system");
    }
    if (error.code === "auth/email-already-exists" || error.code === "auth/email-already-in-use") {
      throw new HttpsError("already-exists", "This email is already registered");
    }
    if (error.code === "auth/invalid-email") {
      throw new HttpsError("invalid-argument", "Invalid email address format");
    }

    if (error instanceof HttpsError) {
      throw error;
    }

    throw new HttpsError(
      "internal", 
      error.message || "An unexpected error occurred while updating the email"
    );
  }
});

// ================
// CREATE ADMIN USER
// ================
interface CreateAdminRequest {
  email: string;
  password: string;
  createdBy: string;
}

export const createAdminUser = functions.https.onCall({ 
  region: "asia-southeast1",
  cors: true 
}, async (request: CallableRequest<CreateAdminRequest>) => {
  logger.info("createAdminUser function called", { 
    caller: request.auth?.uid,
    email: request.data.email 
  });

  if (!request.auth) {
    throw new HttpsError("unauthenticated", "User not authenticated");
  }
  const callerUid = request.auth.uid;

  try {
    const callerDoc = await db.doc(`admins/${callerUid}`).get();
    if (!callerDoc.exists) {
      throw new HttpsError(
        "permission-denied",
        "Caller is not registered as an admin"
      );
    }
    const callerData = callerDoc.data();
    if (callerData?.role !== "head") {
      throw new HttpsError(
        "permission-denied",
        "Only head admins can create new admins"
      );
    }

    const { email, password, createdBy } = request.data;

    if (!email || !password) {
      throw new HttpsError(
        "invalid-argument",
        "Email and password are required"
      );
    }
    if (password.length < 6) {
      throw new HttpsError(
        "invalid-argument",
        "Password must be at least 6 characters long"
      );
    }

    const userRecord = await auth.createUser({
      email: email.trim().toLowerCase(),
      password: password,
      emailVerified: false,
    });
    logger.info("Auth user created successfully", { uid: userRecord.uid });

    const adminData = {
      email: email.trim().toLowerCase(),
      role: "admin",
      createdAt: FieldValue.serverTimestamp(),
      createdBy: createdBy || callerUid,
      createdByEmail: (callerData?.email ?? null),
      updatedAt: FieldValue.serverTimestamp(),
    };
    await db.doc(`admins/${userRecord.uid}`).set(adminData);
    logger.info("Admin document created successfully", { uid: userRecord.uid });

    return { 
      success: true, 
      uid: userRecord.uid,
      email: adminData.email,
      role: adminData.role
    };

  } catch (error: any) {
    logger.error("Error creating admin user:", error);

    if (error.code === "auth/email-already-exists" || 
        error.code === "auth/email-already-in-use") {
      throw new HttpsError(
        "already-exists",
        "This email is already registered"
      );
    }
    if (error.code === "auth/invalid-email") {
      throw new HttpsError(
        "invalid-argument",
        "Invalid email address format"
      );
    }
    if (error.code === "auth/weak-password") {
      throw new HttpsError(
        "invalid-argument",
        "Password is too weak"
      );
    }

    if (error instanceof HttpsError) {
      throw error;
    }

    throw new HttpsError(
      "internal", 
      error.message || "An unexpected error occurred while creating the admin user"
    );
  }
});

// ================
// DELETE ADMIN USER (FIXED: .exists is a boolean, not a function)
// ================
interface DeleteAdminRequest {
  uid: string;
}

export const deleteAdminUser = functions.https.onCall({ 
  region: "asia-southeast1",
  cors: true 
}, async (request: CallableRequest<DeleteAdminRequest>) => {
  logger.info("deleteAdminUser function called", { 
    caller: request.auth?.uid,
    target: request.data.uid 
  });

  if (!request.auth) {
    throw new HttpsError("unauthenticated", "User not authenticated");
  }
  const callerUid = request.auth.uid;
  const targetUid = request.data.uid;

  if (!targetUid) {
    throw new HttpsError("invalid-argument", "User UID is required");
  }
  if (callerUid === targetUid) {
    throw new HttpsError("failed-precondition", "You cannot delete yourself");
  }

  try {
    const callerDoc = await db.doc(`admins/${callerUid}`).get();
    if (!callerDoc.exists) {
      throw new HttpsError("permission-denied", "Caller is not registered as an admin");
    }
    const callerData = callerDoc.data();
    if (callerData?.role !== "head") {
      throw new HttpsError("permission-denied", "Only head admins can delete other admins");
    }

    const targetDoc = await db.doc(`admins/${targetUid}`).get();
    if (!targetDoc.exists) {
      throw new HttpsError("not-found", "The specified user is not an admin");
    }
    const targetData = targetDoc.data();
    if (targetData?.role === "head") {
      throw new HttpsError("permission-denied", "Cannot delete other head admins");
    }

    // ✅ Check if user has an active session
    const sessionRef = db.doc(`activeSessions/${targetUid}`);
    const sessionSnap = await sessionRef.get();

    // ✅ FIXED: .exists is a BOOLEAN, not a function → NO parentheses
    if (sessionSnap.exists) {
      await db.runTransaction(async (transaction) => {
        const statsRef = db.doc("stats/activeUsers");
        const statsSnap = await transaction.get(statsRef);
        const currentCount = statsSnap.exists ? (statsSnap.data()?.count || 0) : 0;
        const newCount = Math.max(0, currentCount - 1);
        transaction.set(statsRef, { count: newCount }, { merge: true });
        transaction.delete(sessionRef);
      });
      logger.info("Active session removed and counter decremented", { uid: targetUid });
    }

    // Delete admin doc
    await db.doc(`admins/${targetUid}`).delete();
    logger.info("Admin document deleted successfully", { uid: targetUid });

    // Delete Auth user
    await auth.deleteUser(targetUid);
    logger.info("Auth user deleted successfully", { uid: targetUid });

    return { 
      success: true,
      message: "Admin user deleted successfully"
    };

  } catch (error: any) {
    logger.error("Error deleting admin user:", error);

    if (error.code === "auth/user-not-found") {
      throw new HttpsError("not-found", "User not found in authentication system");
    }

    if (error instanceof HttpsError) {
      throw error;
    }

    throw new HttpsError(
      "internal", 
      error.message || "An unexpected error occurred while deleting the admin user"
    );
  }
});

// ================
// GET ADMIN INFO
// ================
export const getAdminInfo = functions.https.onCall({ 
  region: "asia-southeast1",
  cors: true 
}, async (request: CallableRequest<{ uid?: string }>) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "User not authenticated");
  }

  const callerUid = request.auth.uid;
  const targetUid = request.data.uid || callerUid;

  try {
    const callerDoc = await db.doc(`admins/${callerUid}`).get();
    if (!callerDoc.exists) {
      throw new HttpsError("permission-denied", "Caller is not an admin");
    }

    const callerData = callerDoc.data();
    
    if (targetUid !== callerUid && callerData?.role !== "head") {
      throw new HttpsError("permission-denied", "Only head admins can view other admin info");
    }

    const targetDoc = await db.doc(`admins/${targetUid}`).get();
    if (!targetDoc.exists) {
      throw new HttpsError("not-found", "Admin not found");
    }

    const targetData = targetDoc.data();
    
    return {
      success: true,
      admin: {
        uid: targetUid,
        email: targetData?.email,
        role: targetData?.role,
        createdAt: targetData?.createdAt,
        createdBy: targetData?.createdBy
      }
    };

  } catch (error: any) {
    logger.error("Error getting admin info:", error);
    
    if (error instanceof HttpsError) {
      throw error;
    }

    throw new HttpsError("internal", error.message || "Failed to get admin info");
  }
});