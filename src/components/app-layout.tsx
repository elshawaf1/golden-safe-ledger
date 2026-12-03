import { useQueryClient } from "@tanstack/react-query";
import { History, Home, LogOut, ReceiptText, Vault } from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { SHOP_NAME } from "@/lib/shop";

const NAV = [
  { to: "/dashboard", label: "الرئيسية", icon: Home },
  { to: "/operations", label: "تسجيل العمليات", icon: ReceiptText },
  { to: "/safe", label: "الخزنة اليوم", icon: Vault },
  { to: "/history", label: "سجل الأيام", icon: History },
] as const;

export function AppLayout() {
  const qc = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate("/auth", { replace: true });
  }

  return (
    <div className="min-h-screen bg-background md:flex">
      <aside className="hidden w-60 shrink-0 flex-col border-e bg-sidebar p-4 md:flex">
        <div className="mb-6 flex items-center gap-2 text-lg font-bold">
          <span className="h-8 w-8 rounded-full bg-primary" aria-hidden />
          {SHOP_NAME}
        </div>
        <nav className="flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-3 text-sidebar-foreground hover:bg-sidebar-accent ${
                  isActive ? "bg-sidebar-accent font-semibold text-sidebar-primary" : ""
                }`
              }
            >
              <Icon className="h-5 w-5" /> {label}
            </NavLink>
          ))}
        </nav>
        <button
          onClick={signOut}
          className="mt-auto flex items-center gap-3 rounded-lg px-3 py-3 text-muted-foreground hover:bg-sidebar-accent"
        >
          <LogOut className="h-5 w-5" /> تسجيل الخروج
        </button>
      </aside>
      <header className="flex items-center justify-between border-b bg-card px-4 py-3 md:hidden">
        <span className="font-bold">{SHOP_NAME}</span>
        <button onClick={signOut} aria-label="تسجيل الخروج" className="p-2 text-muted-foreground">
          <LogOut className="h-5 w-5" />
        </button>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 p-4 pb-24 md:p-8">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 grid grid-cols-4 border-t bg-card md:hidden">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 py-2 text-xs text-muted-foreground ${
                isActive ? "font-semibold text-primary" : ""
              }`
            }
          >
            <Icon className="h-5 w-5" /> {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
