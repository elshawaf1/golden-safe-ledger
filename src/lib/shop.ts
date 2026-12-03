import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const SHOP_NAME = "الصفا والمروة";
export const KARATS = [24, 22, 21, 18, 14] as const;

export function cairoToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
}

const egpFmt = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export const egp = (n: number | string | null | undefined) =>
  `${egpFmt.format(Number(n ?? 0))} ج.م`;
export const grams = (n: number | string) =>
  `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }).format(Number(n))} جم`;
export const formatDate = (d: string) =>
  new Intl.DateTimeFormat("ar-EG", { dateStyle: "full", timeZone: "UTC" }).format(
    new Date(`${d}T00:00:00Z`),
  );
export const formatTime = (ts: string) =>
  new Intl.DateTimeFormat("ar-EG", { timeStyle: "short", timeZone: "Africa/Cairo" }).format(
    new Date(ts),
  );

export const MOVEMENT_LABELS: Record<string, string> = {
  opening: "رصيد افتتاح",
  sale: "بيع",
  purchase: "شراء",
  manual_addition: "إضافة يدوية",
  manual_deduction: "خصم يدوي",
};
export const isOutflow = (t: string) => t === "purchase" || t === "manual_deduction";

export function errorMessage(e: unknown): string {
  if (e && typeof e === "object" && "message" in e && typeof e.message === "string") {
    if (/fetch|network/i.test(e.message)) return "تعذر الاتصال بالخادم، حاول مرة أخرى";
    return e.message;
  }
  return "حدث خطأ غير متوقع";
}

export const dayQuery = (date: string) =>
  queryOptions({
    queryKey: ["day", date],
    queryFn: async () => {
      const { data: day, error } = await supabase
        .from("business_days")
        .select("*")
        .eq("business_date", date)
        .maybeSingle();
      if (error) throw error;
      if (!day) return { day: null, transactions: [], movements: [] };
      const [tx, mv] = await Promise.all([
        supabase
          .from("transactions")
          .select("*")
          .eq("business_day_id", day.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("safe_transactions")
          .select("*")
          .eq("business_day_id", day.id)
          .order("created_at", { ascending: true }),
      ]);
      if (tx.error) throw tx.error;
      if (mv.error) throw mv.error;
      return { day, transactions: tx.data, movements: mv.data };
    },
  });

export const daysQuery = () =>
  queryOptions({
    queryKey: ["days"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("business_days")
        .select("*")
        .order("business_date", { ascending: false })
        .limit(365);
      if (error) throw error;
      return data;
    },
  });
