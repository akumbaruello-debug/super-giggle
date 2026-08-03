"use client";

import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase/client";
import { useEffect } from "react";

export default function Logout() {
  const router = useRouter();

  useEffect(() => {
    const handleLogout = async () => {
      await supabase.auth.signOut();
      router.push("/login");
    };

    handleLogout();
  }, [router]);

  return null;
}