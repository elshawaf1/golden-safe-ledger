import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cairoToday, dayQuery, egp, errorMessage, KARATS } from "@/lib/shop";
import { OpenDayCard, TransactionsTable } from "@/components/shop-ui";
import { PageSpinner } from "@/components/page-spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Row = {
  key: string;
  requestId: string;
  type: "sale" | "purchase";
  product: string;
  weight: string;
  karat: string;
  otherKarat: string;
  amount: string;
  goldPrice: string;
  notes: string;
};

function emptyRow(): Row {
  return {
    key: crypto.randomUUID(),
    requestId: crypto.randomUUID(),
    type: "sale",
    product: "",
    weight: "",
    karat: "21",
    otherKarat: "",
    amount: "",
    goldPrice: "",
    notes: "",
  };
}

function rowKarat(row: Row): number {
  return row.karat === "other" ? Number(row.otherKarat) : Number(row.karat);
}

function rowValid(row: Row): boolean {
  const karat = rowKarat(row);
  return (
    row.product.trim() !== "" &&
    Number(row.weight) > 0 &&
    Number.isInteger(karat) &&
    karat >= 1 &&
    karat <= 24 &&
    Number(row.amount) > 0 &&
    Number(row.goldPrice) > 0
  );
}

export function OperationsPage() {
  const { data, isLoading } = useQuery(dayQuery(cairoToday()));

  if (isLoading) return <PageSpinner />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">تسجيل العمليات</h1>
      {data?.day ? <BatchForm balance={Number(data.day.closing_balance)} /> : <OpenDayCard />}
      <section>
        <h2 className="mb-3 text-lg font-bold">عمليات اليوم</h2>
        <TransactionsTable transactions={data?.transactions ?? []} />
      </section>
    </div>
  );
}

function BatchForm({ balance }: { balance: number }) {
  const qc = useQueryClient();
  const [rows, setRows] = useState<Row[]>(() => [emptyRow()]);

  const update = (key: string, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const addRow = () => setRows((rs) => [...rs, emptyRow()]);

  const removeRow = (key: string) =>
    setRows((rs) => (rs.length > 1 ? rs.filter((r) => r.key !== key) : rs));

  const { badKeys, overspent } = useMemo(() => {
    let projected = balance;
    const bad = new Set<string>();
    for (const row of rows) {
      const amount = Number(row.amount) || 0;
      projected += row.type === "sale" ? amount : -amount;
      if (projected < 0) bad.add(row.key);
    }
    return { badKeys: bad, overspent: bad.size > 0 };
  }, [rows, balance]);

  const allValid = rows.every(rowValid);
  const canSubmit = allValid && !overspent;

  const m = useMutation({
    mutationFn: async () => {
      const items = rows.map((row) => ({
        request_id: row.requestId,
        type: row.type,
        product: row.product.trim(),
        weight: Number(row.weight),
        karat: rowKarat(row),
        amount: Number(row.amount),
        gold_price: Number(row.goldPrice),
        notes: row.notes.trim() || null,
      }));
      const { error } = await supabase.rpc("record_gold_transactions", { p_items: items });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(`تم حفظ ${rows.length} عملية وتحديث الخزنة`);
      setRows([emptyRow()]);
      qc.invalidateQueries();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit && !m.isPending) m.mutate();
      }}
    >
      {rows.map((row, index) => {
        const karat = rowKarat(row);
        const bad = badKeys.has(row.key);
        return (
          <div key={row.key} className="rounded-xl border bg-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-bold">عملية {index + 1}</span>
              <button
                type="button"
                onClick={() => removeRow(row.key)}
                disabled={rows.length === 1}
                aria-label="حذف العملية"
                className="flex items-center gap-1 rounded-md p-1 text-sm text-destructive disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" /> حذف
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="نوع العملية">
              {(["sale", "purchase"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={row.type === t}
                  onClick={() => update(row.key, { type: t })}
                  className={`h-12 rounded-lg border-2 text-lg font-bold ${
                    row.type === t
                      ? t === "sale"
                        ? "border-success bg-success/10 text-success"
                        : "border-destructive bg-destructive/10 text-destructive"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  {t === "sale" ? "بيع" : "شراء"}
                </button>
              ))}
            </div>

            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor={`product-${row.key}`}>اسم المنتج</Label>
                <Input
                  id={`product-${row.key}`}
                  className="mt-1 h-12"
                  maxLength={200}
                  value={row.product}
                  onChange={(e) => update(row.key, { product: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor={`weight-${row.key}`}>وزن الجرامات</Label>
                <Input
                  id={`weight-${row.key}`}
                  type="number"
                  inputMode="decimal"
                  min="0.001"
                  step="0.001"
                  className="mt-1 h-12"
                  value={row.weight}
                  onChange={(e) => update(row.key, { weight: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor={`karat-${row.key}`}>العيار</Label>
                <select
                  id={`karat-${row.key}`}
                  className="mt-1 h-12 w-full rounded-md border bg-background px-3"
                  value={row.karat}
                  onChange={(e) => update(row.key, { karat: e.target.value })}
                >
                  {KARATS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                  <option value="other">أخرى</option>
                </select>
                {row.karat === "other" && (
                  <Input
                    aria-label="عيار آخر"
                    type="number"
                    min="1"
                    max="24"
                    step="1"
                    className="mt-2 h-12"
                    value={row.otherKarat}
                    onChange={(e) => update(row.key, { otherKarat: e.target.value })}
                    required
                  />
                )}
              </div>
              <div>
                <Label htmlFor={`amount-${row.key}`}>المبلغ (ج.م)</Label>
                <Input
                  id={`amount-${row.key}`}
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  className="mt-1 h-12"
                  value={row.amount}
                  onChange={(e) => update(row.key, { amount: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor={`price-${row.key}`}>
                  سعر الذهب وقت {row.type === "sale" ? "البيع" : "الشراء"} (ج.م/جم)
                </Label>
                <Input
                  id={`price-${row.key}`}
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  className="mt-1 h-12"
                  value={row.goldPrice}
                  onChange={(e) => update(row.key, { goldPrice: e.target.value })}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor={`notes-${row.key}`}>ملاحظات (اختياري)</Label>
                <Textarea
                  id={`notes-${row.key}`}
                  className="mt-1 min-h-20"
                  maxLength={1000}
                  value={row.notes}
                  onChange={(e) => update(row.key, { notes: e.target.value })}
                />
              </div>
            </div>

            {bad && (
              <p className="mt-2 text-sm text-destructive">
                هذه العملية تجعل رصيد الخزنة أقل من صفر (الرصيد {egp(balance)}).
              </p>
            )}
            {!bad && row.karat === "other" && !Number.isInteger(karat) && (
              <p className="mt-2 text-sm text-destructive">أدخل عياراً صحيحاً بين 1 و24.</p>
            )}
          </div>
        );
      })}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="button" size="lg" variant="outline" className="h-12" onClick={addRow}>
          <Plus className="ms-1 h-5 w-5" /> إضافة صف
        </Button>
        <Button
          type="submit"
          size="lg"
          className="h-12 flex-1 text-lg"
          disabled={!canSubmit || m.isPending}
        >
          {m.isPending ? "جارٍ الحفظ..." : `حفظ الكل (${rows.length})`}
        </Button>
      </div>
      {overspent && (
        <p className="text-sm text-destructive">
          إجمالي عمليات الشراء يتجاوز رصيد الخزنة ({egp(balance)}). عدّل المبالغ أو أضف عملية بيع.
        </p>
      )}
    </form>
  );
}
