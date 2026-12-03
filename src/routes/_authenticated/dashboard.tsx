import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { cairoToday, dayQuery, egp, formatDate, SHOP_NAME } from "@/lib/shop";
import { MovementsTable, OpenDayCard, Stat } from "@/components/shop-ui";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: `الرئيسية — ${SHOP_NAME}` },
      { name: "description", content: "ملخص اليوم ورصيد الخزنة" },
      { property: "og:title", content: `الرئيسية — ${SHOP_NAME}` },
      { property: "og:description", content: "ملخص اليوم ورصيد الخزنة" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(dayQuery(cairoToday())),
  component: Dashboard,
});

function Dashboard() {
  const today = cairoToday();
  const { data } = useSuspenseQuery(dayQuery(today));
  const d = data.day;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">الرئيسية</h1>
        <p className="text-muted-foreground">{formatDate(today)}</p>
      </div>
      {!d ? (
        <OpenDayCard />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <div className="col-span-2 lg:col-span-1"><Stat label="رصيد الخزنة الحالي" value={egp(d.closing_balance)} tone="gold" /></div>
            <Stat label="رصيد الافتتاح" value={egp(d.opening_balance)} />
            <Stat label={`المبيعات (${d.sales_count})`} value={egp(d.total_sales)} tone="in" />
            <Stat label={`المشتريات (${d.purchases_count})`} value={egp(d.total_purchases)} tone="out" />
            <Stat label="إضافات يدوية" value={egp(d.total_additions)} tone="in" />
            <Stat label="خصومات يدوية" value={egp(d.total_deductions)} tone="out" />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg"><Link to="/operations">تسجيل بيع / شراء</Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/safe">إضافة / خصم نقدية</Link></Button>
          </div>
          <section>
            <h2 className="mb-3 text-lg font-bold">آخر الحركات</h2>
            <MovementsTable movements={data.movements.slice(0, 8)} />
          </section>
        </>
      )}
    </div>
  );
}
