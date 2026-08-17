"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase/client";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      if (data.user) {
        try {
          const profileRes = await fetch("/api/users/profile", {
            headers: { Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}` }
          });
          if (!profileRes.ok) {
            const errData = await profileRes.json();
            setError(errData.error || "Authentication failed");
            await supabase.auth.signOut();
            return;
          }
          await fetch("/api/auth/log-login", {
            method: "POST",
            headers: { "Content-Type": "application/json" }
          });
        } catch {
        }
      }
      router.push("/dashboard");
    }
    setLoading(false);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError("Please enter your email address to reset your password");
      return;
    }

    setLoading(true);
    setError("");

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/reset-password`
    });

    if (resetError) {
      setError(resetError.message);
    } else {
      setError("Password reset email sent. Check your inbox.");
    }
    setLoading(false);
  };

  return (
    <div className="flex items-center justify-center h-screen bg-muted">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-md bg-card p-8 rounded-lg shadow-md border"
      >
        <h2 className="text-2xl font-semibold mb-6 text-foreground">Login</h2>

        <div className="mb-4">
          <label htmlFor="email" className="block text-sm font-medium text-foreground mb-1">
            Email address
          </label>
          <Input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="user@example.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="mb-4">
          <label htmlFor="password" className="block text-sm font-medium text-foreground mb-1">
            Password
          </label>
          <Input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />
        </div>

        <div className="mb-4 text-right">
          <button
            type="button"
            onClick={handleForgotPassword}
            className="text-sm text-primary hover:underline"
          >
            Forgot password?
          </button>
        </div>

        {error && <p className="text-sm text-destructive mb-2">{error}</p>}

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Logging in..." : "Login"}
        </Button>
      </form>
    </div>
  );
}