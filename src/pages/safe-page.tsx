import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cairoToday, dayQuery, egp, errorMessage } from "@/lib/shop";
import { MovementsTable, OpenDayCard, Stat } from "@/components/shop-ui";
import { PageSpinner } from "@/components/page-spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function SafePage() {
  const { data, isLoading } = useQuery(dayQuery(cairoToday()));

  if (isLoading) return <PageSpinner />;
  const d = data?.day;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">الخزنة اليوم</h1>
      {!d ? (
        <OpenDayCard />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="col-span-2 lg:col-span-1">
              <Stat label="الرصيد الحالي" value={egp(d.closing_balance)} tone="gold" />
            </div>
            <Stat label="رصيد الافتتاح" value={egp(d.opening_balance)} />
            <Stat
              label="إجمالي الداخل"
              value={egp(Number(d.total_sales) + Number(d.total_additions))}
              tone="in"
            />
            <Stat
              label="إجمالي الخارج"
              value={egp(Number(d.total_purchases) + Number(d.total_deductions))}
              tone="out"
            />
          </div>
          <AdjustForm balance={Number(d.closing_balance)} />
        </>
      )}
      <section>
        <h2 className="mb-3 text-lg font-bold">حركات الخزنة</h2>
        <MovementsTable movements={data?.movements ?? []} />
      </section>
    </div>
  );
}

function AdjustForm({ balance }: { balance: number }) {
  const qc = useQueryClient();
  const [dir, setDir] = useState<"addition" | "deduction">("addition");
  const [amount, setAmount] = useState("");
  const [desc, setDesc] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const amt = Number(amount);
  const insufficient = dir === "deduction" && amt > balance;
  const valid = amt > 0 && desc.trim() !== "" && !insufficient;

  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("record_manual_adjustment", {
        p_request_id: requestId,
        p_direction: dir,
        p_amount: amt,
        p_description: desc.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(dir === "addition" ? "تمت إضافة المبلغ للخزنة" : "تم خصم المبلغ من الخزنة");
      setAmount("");
      setDesc("");
      setConfirm(false);
      setRequestId(crypto.randomUUID());
      qc.invalidateQueries();
    },
    onError: (e) => {
      setConfirm(false);
      toast.error(errorMessage(e));
    },
  });

  return (
    <form
      className="space-y-4 rounded-xl border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) setConfirm(true);
      }}
    >
      <h2 className="text-lg font-bold">إضافة أو خصم نقدية يدوياً</h2>
      <div className="grid grid-cols-2 gap-2">
        {(["addition", "deduction"] as const).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={dir === t}
            onClick={() => setDir(t)}
            className={`h-12 rounded-lg border-2 font-bold ${
              dir === t
                ? t === "addition"
                  ? "border-success bg-success/10 text-success"
                  : "border-destructive bg-destructive/10 text-destructive"
                : "border-border text-muted-foreground"
            }`}
          >
            {t === "addition" ? "إضافة" : "خصم"}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="adj-amount">المبلغ (ج.م)</Label>
          <Input
            id="adj-amount"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            className="mt-1 h-12"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          {insufficient && (
            <p className="mt-1 text-sm text-destructive">المبلغ أكبر من رصيد الخزنة</p>
          )}
        </div>
        <div>
          <Label htmlFor="adj-desc">الوصف</Label>
          <Input
            id="adj-desc"
            className="mt-1 h-12"
            maxLength={300}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            required
          />
        </div>
      </div>
      <Button type="submit" size="lg" className="h-12 w-full" disabled={!valid || m.isPending}>
        تأكيد
      </Button>
      <AlertDialog open={confirm} onOpenChange={(o) => !m.isPending && setConfirm(o)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {dir === "addition" ? "تأكيد الإضافة" : "تأكيد الخصم"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {dir === "addition" ? "إضافة" : "خصم"} {egp(amt)} — {desc}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={m.isPending}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              disabled={m.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!m.isPending) m.mutate();
              }}
            >
              {m.isPending ? "جارٍ الحفظ..." : "تأكيد"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
