"use client";

import type React from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Eye, EyeOff } from "lucide-react";
import Image from "next/image";

import { auth, db } from "@/lib/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp, runTransaction } from "firebase/firestore";

const JUST_LOGGED_IN_KEY = "justLoggedIn"; // 🔑 Must match the key in Home.tsx

interface LoginFormProps {
  onLogin: (success: boolean) => void;
}

export function LoginForm({ onLogin }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      // ✅ CRITICAL: Set the flag BEFORE signing in
      // This ensures onAuthStateChanged (in Home) sees it
      sessionStorage.setItem(JUST_LOGGED_IN_KEY, "true");

      const userCred = await signInWithEmailAndPassword(auth, email, password);
      const user = userCred.user;
      const uid = user.uid;

      const adminDoc = await getDoc(doc(db, "admins", uid));
      if (!adminDoc.exists()) {
        // ❌ Not an admin → clear flag
        sessionStorage.removeItem(JUST_LOGGED_IN_KEY);
        setError("This account is not registered as an admin.");
        onLogin(false);
        setIsLoading(false);
        return;
      }

      await setDoc(
        doc(db, "users", uid),
        {
          email: user.email,
          lastActive: serverTimestamp(),
          createdAt: serverTimestamp(),
        },
        { merge: true }
      );

      // Increment active user count if needed
      await runTransaction(db, async (transaction) => {
        const sessionRef = doc(db, "activeSessions", uid);
        const sessionSnap = await transaction.get(sessionRef);
        const statsRef = doc(db, "stats", "activeUsers");

        if (!sessionSnap.exists()) {
          const statsSnap = await transaction.get(statsRef);
          const currentCount = statsSnap.exists() ? (statsSnap.data()?.count || 0) : 0;
          transaction.set(statsRef, { count: currentCount + 1 }, { merge: true });
        }

        transaction.set(sessionRef, {
          email: user.email,
          timestamp: serverTimestamp(),
        });
      });

      onLogin(true);
    } catch (err: any) {
      console.error("Auth error:", err);
      // ❌ Login failed → clear flag
      sessionStorage.removeItem(JUST_LOGGED_IN_KEY);
      setError(err.message || "Authentication failed. Please try again.");
      onLogin(false);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="light min-h-screen relative flex items-center justify-center p-3 sm:p-4 lg:p-6 overflow-hidden bg-cover bg-center"
      style={{ backgroundImage: "url('/images/tagudinTH.jpg')" }}
    >
      <div className="absolute inset-0 bg-white/40 backdrop-blur-none" />
      <Card className="w-full max-w-sm sm:max-w-md shadow-xl border border-white/30 bg-white/95 backdrop-blur relative z-10 text-black">
        <CardHeader className="text-center space-y-4 sm:space-y-6 p-4 sm:p-6">
          <div className="flex justify-center items-center gap-3 sm:gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 relative">
              <Image
                src="/images/bg1.jpg"
                alt="Department of Agriculture Logo 1"
                fill
                className="object-contain"
              />
            </div>
            <div className="w-16 h-16 sm:w-20 sm:h-20 relative">
              <Image
                src="/images/L1.png"
                alt="Department of Agriculture Logo 2"
                fill
                className="object-contain"
              />
            </div>
          </div>
          <div>
            <CardTitle className="text-xl sm:text-2xl font-bold text-green-900">
              ScanRice Admin Portal
            </CardTitle>
            <CardDescription className="text-gray-700 mt-2 text-sm sm:text-base">
              Department of Agriculture – Rice Disease Management System
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-gray-800 text-sm">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your admin email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-white text-black h-12 text-base"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-gray-800 text-sm">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="bg-white text-black pr-12 h-12 text-base"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-12 px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-600" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-600" />
                  )}
                </Button>
              </div>
            </div>
            {error && (
              <Alert variant="destructive" className="text-sm">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Button
              type="submit"
              className="w-full bg-green-700 hover:bg-green-800 text-white h-12 text-base font-medium"
              disabled={isLoading}
            >
              {isLoading ? "Signing In..." : "Sign In"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}