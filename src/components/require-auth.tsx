import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { PageSpinner } from "@/components/page-spinner";

export function RequireAuth() {
  const [status, setStatus] = useState<"loading" | "in" | "out">("loading");

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active) setStatus(data.user ? "in" : "out");
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setStatus(session ? "in" : "out");
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  if (status === "loading") return <PageSpinner />;
  if (status === "out") return <Navigate to="/auth" replace />;
  return <Outlet />;
}
