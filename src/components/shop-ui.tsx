import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { egp, errorMessage, formatTime, grams, isOutflow, MOVEMENT_LABELS } from "@/lib/shop";
import type { Database } from "@/integrations/supabase/types";

type Movement = Database["public"]["Tables"]["safe_transactions"]["Row"];
type Tx = Database["public"]["Tables"]["transactions"]["Row"];

export function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "gold" | "in" | "out";
}) {
  const toneCls =
    tone === "gold" ? "bg-primary text-primary-foreground" : "bg-card text-card-foreground border";
  const valueCls = tone === "in" ? "text-success" : tone === "out" ? "text-destructive" : "";
  return (
    <div className={`rounded-xl p-4 shadow-xs ${toneCls}`}>
      <div className="text-sm opacity-80">{label}</div>
      <div className={`mt-1 text-xl font-bold tabular-nums sm:text-2xl ${valueCls}`}>{value}</div>
    </div>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
      {text}
    </div>
  );
}

export function OpenDayCard() {
  const qc = useQueryClient();
  const [amount, setAmount] = useState("");
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("open_business_day", {
        p_request_id: requestId,
        p_opening: Number(amount),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تم فتح اليوم وحفظ رصيد الافتتاح");
      setRequestId(crypto.randomUUID());
      qc.invalidateQueries();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const valid = amount !== "" && Number(amount) >= 0;
  return (
    <form
      className="rounded-xl border-2 border-primary/40 bg-accent p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !m.isPending) m.mutate();
      }}
    >
      <h2 className="text-lg font-bold">بداية يوم العمل</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        أدخل النقدية الفعلية الموجودة في الخزنة الآن. سيتم حفظها كرصيد افتتاح اليوم.
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Label htmlFor="opening">رصيد الافتتاح (ج.م)</Label>
          <Input
            id="opening"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            className="mt-1 h-12 text-lg"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
        <Button type="submit" size="lg" className="h-12" disabled={!valid || m.isPending}>
          {m.isPending ? "جارٍ الحفظ..." : "فتح اليوم"}
        </Button>
      </div>
    </form>
  );
}

export function MovementsTable({ movements }: { movements: Movement[] }) {
  if (movements.length === 0) return <EmptyState text="لا توجد حركات بعد" />;
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted text-muted-foreground">
          <tr>
            <th className="p-3 text-start">الوقت</th>
            <th className="p-3 text-start">النوع</th>
            <th className="p-3 text-start">الوصف</th>
            <th className="p-3 text-start">المبلغ</th>
            <th className="p-3 text-start">الرصيد بعد</th>
          </tr>
        </thead>
        <tbody>
          {movements.map((mv) => (
            <tr key={mv.id} className="border-t">
              <td className="p-3 whitespace-nowrap">{formatTime(mv.created_at)}</td>
              <td className="p-3 whitespace-nowrap">
                {MOVEMENT_LABELS[mv.movement_type] ?? mv.movement_type}
              </td>
              <td className="p-3 min-w-40">{mv.description}</td>
              <td
                className={`p-3 whitespace-nowrap font-semibold tabular-nums ${isOutflow(mv.movement_type) ? "text-destructive" : "text-success"}`}
              >
                {mv.movement_type === "opening" ? "" : isOutflow(mv.movement_type) ? "− " : "+ "}
                {egp(mv.amount)}
              </td>
              <td className="p-3 whitespace-nowrap tabular-nums">{egp(mv.balance_after)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TransactionsTable({ transactions }: { transactions: Tx[] }) {
  if (transactions.length === 0) return <EmptyState text="لا توجد عمليات بيع أو شراء" />;
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted text-muted-foreground">
          <tr>
            <th className="p-3 text-start">الوقت</th>
            <th className="p-3 text-start">النوع</th>
            <th className="p-3 text-start">المنتج</th>
            <th className="p-3 text-start">الوزن</th>
            <th className="p-3 text-start">العيار</th>
            <th className="p-3 text-start">سعر الجرام</th>
            <th className="p-3 text-start">المبلغ</th>
            <th className="p-3 text-start">ملاحظات</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => (
            <tr key={t.id} className="border-t">
              <td className="p-3 whitespace-nowrap">{formatTime(t.created_at)}</td>
              <td className="p-3">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${t.transaction_type === "sale" ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`}
                >
                  {t.transaction_type === "sale" ? "بيع" : "شراء"}
                </span>
              </td>
              <td className="p-3 min-w-32">{t.product_name}</td>
              <td className="p-3 whitespace-nowrap tabular-nums">{grams(t.weight_grams)}</td>
              <td className="p-3 tabular-nums">{t.karat}</td>
              <td className="p-3 whitespace-nowrap tabular-nums">{egp(t.gold_price)}</td>
              <td className="p-3 whitespace-nowrap font-semibold tabular-nums">{egp(t.amount)}</td>
              <td className="p-3 min-w-32 text-muted-foreground">{t.notes ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
