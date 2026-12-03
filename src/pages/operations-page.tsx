import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cairoToday, dayQuery, egp, errorMessage, KARATS } from "@/lib/shop";
import { OpenDayCard, TransactionsTable } from "@/components/shop-ui";
import { PageSpinner } from "@/components/page-spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function OperationsPage() {
  const { data, isLoading } = useQuery(dayQuery(cairoToday()));

  if (isLoading) return <PageSpinner />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">تسجيل العمليات</h1>
      {data?.day ? <TxForm balance={Number(data.day.closing_balance)} /> : <OpenDayCard />}
      <section>
        <h2 className="mb-3 text-lg font-bold">عمليات اليوم</h2>
        <TransactionsTable transactions={data?.transactions ?? []} />
      </section>
    </div>
  );
}

function TxForm({ balance }: { balance: number }) {
  const qc = useQueryClient();
  const [type, setType] = useState<"sale" | "purchase">("sale");
  const [product, setProduct] = useState("");
  const [weight, setWeight] = useState("");
  const [karat, setKarat] = useState("21");
  const [otherKarat, setOtherKarat] = useState("");
  const [amount, setAmount] = useState("");
  const [goldPrice, setGoldPrice] = useState("");
  const [notes, setNotes] = useState("");
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());

  const karatNum = karat === "other" ? Number(otherKarat) : Number(karat);
  const amt = Number(amount);
  const price = Number(goldPrice);
  const insufficient = type === "purchase" && amt > balance;
  const valid =
    product.trim() !== "" &&
    Number(weight) > 0 &&
    Number.isInteger(karatNum) &&
    karatNum >= 1 &&
    karatNum <= 24 &&
    amt > 0 &&
    price > 0 &&
    !insufficient;

  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("record_gold_transaction", {
        p_request_id: requestId,
        p_type: type,
        p_product: product.trim(),
        p_weight: Number(weight),
        p_karat: karatNum,
        p_amount: amt,
        p_gold_price: price,
        p_notes: notes.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(
        type === "sale"
          ? "تم تسجيل البيع وإضافة المبلغ للخزنة"
          : "تم تسجيل الشراء وخصم المبلغ من الخزنة",
      );
      setProduct("");
      setWeight("");
      setAmount("");
      setGoldPrice("");
      setNotes("");
      setOtherKarat("");
      setRequestId(crypto.randomUUID());
      qc.invalidateQueries();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <form
      className="space-y-4 rounded-xl border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !m.isPending) m.mutate();
      }}
    >
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="نوع العملية">
        {(["sale", "purchase"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={type === t}
            onClick={() => setType(t)}
            className={`h-12 rounded-lg border-2 text-lg font-bold ${
              type === t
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
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="product">اسم المنتج</Label>
          <Input
            id="product"
            className="mt-1 h-12"
            maxLength={200}
            value={product}
            onChange={(e) => setProduct(e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="weight">وزن الجرامات</Label>
          <Input
            id="weight"
            type="number"
            inputMode="decimal"
            min="0.001"
            step="0.001"
            className="mt-1 h-12"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="karat">العيار</Label>
          <select
            id="karat"
            className="mt-1 h-12 w-full rounded-md border bg-background px-3"
            value={karat}
            onChange={(e) => setKarat(e.target.value)}
          >
            {KARATS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
            <option value="other">أخرى</option>
          </select>
          {karat === "other" && (
            <Input
              aria-label="عيار آخر"
              type="number"
              min="1"
              max="24"
              step="1"
              className="mt-2 h-12"
              value={otherKarat}
              onChange={(e) => setOtherKarat(e.target.value)}
              required
            />
          )}
        </div>
        <div>
          <Label htmlFor="amount">المبلغ (ج.م)</Label>
          <Input
            id="amount"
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
            <p className="mt-1 text-sm text-destructive">
              المبلغ أكبر من رصيد الخزنة ({egp(balance)})
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="gold-price">
            سعر الذهب وقت {type === "sale" ? "البيع" : "الشراء"} (ج.م/جم)
          </Label>
          <Input
            id="gold-price"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            className="mt-1 h-12"
            value={goldPrice}
            onChange={(e) => setGoldPrice(e.target.value)}
            required
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="notes">ملاحظات (اختياري)</Label>
          <Textarea
            id="notes"
            className="mt-1 min-h-20"
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </div>
      <Button
        type="submit"
        size="lg"
        className="h-12 w-full text-lg"
        disabled={!valid || m.isPending}
      >
        {m.isPending ? "جارٍ الحفظ..." : type === "sale" ? "تسجيل البيع" : "تسجيل الشراء"}
      </Button>
    </form>
  );
}
