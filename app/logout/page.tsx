"use client";

import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase/client";
import { useEffect } from "react";

export default function Logout() {
  const router = useRouter();

  useEffect(() => {
    const handleLogout = async () => {
      const user = await supabase.auth.getUser();
      if (user.data.user) {
        const session = await supabase.auth.getSession();
        const accessToken = session.data.session?.access_token;
        if (accessToken) {
          try {
            const profileRes = await fetch("/api/users/profile", {
              headers: { Authorization: `Bearer ${accessToken}` }
            });
            if (profileRes.ok) {
              const profile = await profileRes.json();
              await fetch("/api/auth/log-logout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId: profile.id })
              });
            }
          } catch {
            // Audit logging failure should not block logout
          }
        }
      }
      await supabase.auth.signOut();
      router.push("/login");
    };

    handleLogout();
  }, [router]);

  return null;
}