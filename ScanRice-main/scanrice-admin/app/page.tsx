"use client";
import { useEffect, useState } from "react";
import { LoginForm } from "@/components/login-form";
import { AdminDashboard } from "@/components/admin-dashboard";
import PostLoginLanding from "@/components/PostLoginLanding";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { FarmerLoading } from "@/components/farmer-loading";

const JUST_LOGGED_IN_KEY = "justLoggedIn";

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [showLanding, setShowLanding] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setIsAuthenticated(true);
        setUser(firebaseUser);

        // Check if this is a fresh login (set by LoginForm BEFORE sign-in)
        const justLoggedIn = sessionStorage.getItem(JUST_LOGGED_IN_KEY) === "true";

        if (justLoggedIn) {
          setShowLanding(true);
        } else {
          // Existing session (e.g. page reload) → go straight to dashboard
          setShowLanding(false);
        }
      } else {
        // User logged out
        setIsAuthenticated(false);
        setUser(null);
        setShowLanding(false);
        sessionStorage.removeItem(JUST_LOGGED_IN_KEY);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // ✅ DO NOT set sessionStorage here — it's handled in LoginForm!
  const handleLogin = (success: boolean) => {
    // Just notify parent; flag is already set in LoginForm
    if (!success) {
      // Optional: clean up on failure (though LoginForm should handle it)
      sessionStorage.removeItem(JUST_LOGGED_IN_KEY);
    }
  };

  const handleProceedToDashboard = () => {
    // ✅ Clear the flag so future reloads skip the landing
    sessionStorage.removeItem(JUST_LOGGED_IN_KEY);

    setIsTransitioning(true);
    setTimeout(() => {
      setShowLanding(false);
      setIsTransitioning(false);
    }, 600);
  };

  if (loading || isTransitioning) {
    return <FarmerLoading />;
  }

  if (!isAuthenticated) {
    return <LoginForm onLogin={handleLogin} />;
  }

  if (showLanding) {
    return <PostLoginLanding onProceed={handleProceedToDashboard} user={user} />;
  }

  return <AdminDashboard />;
}