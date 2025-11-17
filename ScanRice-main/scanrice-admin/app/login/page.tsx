"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const handleLogin = (success: boolean) => {
    if (success) {
      router.push("/");
    } else {
      setError("Login failed. Check credentials.");
    }
  };

  return (
    <div>
      <LoginForm onLogin={handleLogin} />
      {error && (
        <div className="text-red-600 text-center mt-4">{error}</div>
      )}
    </div>
  );
}
