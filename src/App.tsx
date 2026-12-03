import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { RequireAuth } from "@/components/require-auth";
import { AppLayout } from "@/components/app-layout";
import { AuthPage } from "@/pages/auth-page";
import { DashboardPage } from "@/pages/dashboard-page";
import { OperationsPage } from "@/pages/operations-page";
import { SafePage } from "@/pages/safe-page";
import { HistoryPage } from "@/pages/history-page";
import { DayPage } from "@/pages/day-page";
import { NotFoundPage } from "@/pages/not-found-page";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <HashRouter>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/operations" element={<OperationsPage />} />
              <Route path="/safe" element={<SafePage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/history/:date" element={<DayPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </HashRouter>
      <Toaster position="top-center" richColors />
    </QueryClientProvider>
  );
}
