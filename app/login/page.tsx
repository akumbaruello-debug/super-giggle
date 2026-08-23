"use client";

import { useState } from "react";
import Image from "next/image";
import { supabase } from "../../lib/supabase/client";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useLocale } from "@/lib/i18n/LocaleProvider";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const router = useRouter();
  const { t } = useLocale();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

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
            setLoading(false);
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
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError(t('auth.enterEmailReset'));
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/reset-password`
    });

    if (resetError) {
      setError(resetError.message);
    } else {
      setSuccess(t('auth.passwordResetSent'));
    }
    setLoading(false);
  };

  return (
    <div className="auth-page flex-col gap-6">
      <ThemeToggle variant="floating" />
      <a href="/" aria-label="Perikanan Indonesia — home" className="block">
        <Image
          src="/company-logo.png"
          alt="Perikanan Indonesia — member of ID FOOD"
          width={220}
          height={115}
          priority
          className="h-auto w-[220px] rounded-xl shadow-sm ring-1 ring-border-strong"
        />
      </a>
      <form onSubmit={handleLogin} className="auth-card" noValidate>
        <h2 className="mb-6 text-2xl font-semibold text-foreground">{t('auth.login')}</h2>

        <div className="mb-4">
          <label htmlFor="email" className="mb-1 block text-sm font-medium text-foreground">
            {t('auth.emailAddress')}
          </label>
          <Input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="user@example.com"
            autoComplete="email"
            required
            aria-invalid={!!error || undefined}
          />
        </div>

        <div className="mb-4">
          <label htmlFor="password" className="mb-1 block text-sm font-medium text-foreground">
            {t('auth.password')}
          </label>
          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
              className="pr-10"
              aria-invalid={!!error || undefined}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="mb-4 text-right">
          <button
            type="button"
            onClick={handleForgotPassword}
            className="text-sm text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            {t('auth.forgotPassword')}
          </button>
        </div>

        {error && (
          <p role="alert" className="mb-3 rounded-md border border-destructive-border bg-destructive-bg px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        {success && (
          <p role="status" className="mb-3 rounded-md border border-success-border bg-success-bg px-3 py-2 text-sm text-success-fg">
            {success}
          </p>
        )}

        <Button type="submit" disabled={loading} loading={loading} className="w-full">
          {loading ? t('auth.loggingIn') : t('auth.login')}
        </Button>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          {t('auth.inviteOnly')}
        </p>
      </form>
    </div>
  );
}
