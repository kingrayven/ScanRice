"use client";

import React, { useEffect, useState } from "react";
import { auth, db, firebaseDebugInfo } from "@/lib/firebase";
import { doc, getDoc, collection, getDocs } from "firebase/firestore";

export default function AdminDebug() {
  const [uid, setUid] = useState<string | null>(null);
  const [docData, setDocData] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = auth.onAuthStateChanged(async (user) => {
      if (!user) {
        setUid(null);
        setDocData(null);
        return;
      }
      setUid(user.uid);
      try {
        const snap = await getDoc(doc(db, "admins", user.uid));
        if (snap.exists()) {
          setDocData(snap.data());
          setError(null);
        } else {
          setDocData(null);
          setError("admin doc not found");
        }
      } catch (err: any) {
        setDocData(null);
        setError(err.message || String(err));
      }
    });

    return () => unsub();
  }, []);

  return (
    <div className="p-3 border rounded bg-muted">
      <h4 className="font-medium">Admin debug</h4>
      <div className="text-sm">
        <div>UID: {uid || "(not signed in)"}</div>
        <div>Admin doc: {docData ? JSON.stringify(docData) : "(none)"}</div>
        {error && <div className="text-red-600">Error: {error}</div>}
        <div className="mt-2">
          <div className="text-xs text-muted-foreground">Project: {firebaseDebugInfo().projectId}</div>
          <button
            className="mt-2 px-2 py-1 border rounded text-sm"
            onClick={async () => {
              try {
                const snap = await getDocs(collection(db, "admins"));
                const list = snap.docs.map(d => ({ id: d.id, data: d.data() }));
                alert("Admins list: " + JSON.stringify(list));
              } catch (err: any) {
                alert("List failed: " + (err.code || "") + " - " + (err.message || String(err)));
              }
            }}
          >
            Test: List admins
          </button>
        </div>
      </div>
    </div>
  );
}
