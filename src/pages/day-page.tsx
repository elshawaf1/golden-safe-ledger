import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { dayQuery, egp, formatDate } from "@/lib/shop";
import { MovementsTable, Stat, TransactionsTable } from "@/components/shop-ui";
import { PageSpinner } from "@/components/page-spinner";

export function DayPage() {
  const { date = "" } = useParams<{ date: string }>();
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const { data, isLoading } = useQuery({ ...dayQuery(date), enabled: valid });

  if (isLoading) return <PageSpinner />;

  const d = data?.day;
  if (!valid || !d) {
    return (
      <div className="p-8 text-center">
        <p>لا يوجد سجل لهذا اليوم.</p>
        <Link to="/history" className="text-primary underline">
          العودة لسجل الأيام
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link to="/history" className="text-sm text-muted-foreground">
          → سجل الأيام
        </Link>
        <h1 className="text-2xl font-bold">{formatDate(date)}</h1>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="رصيد الافتتاح" value={egp(d.opening_balance)} />
        <Stat label="رصيد الإغلاق" value={egp(d.closing_balance)} tone="gold" />
        <Stat label={`المبيعات (${d.sales_count})`} value={egp(d.total_sales)} tone="in" />
        <Stat
          label={`المشتريات (${d.purchases_count})`}
          value={egp(d.total_purchases)}
          tone="out"
        />
        <Stat label="إضافات يدوية" value={egp(d.total_additions)} tone="in" />
        <Stat label="خصومات يدوية" value={egp(d.total_deductions)} tone="out" />
      </div>
      <section>
        <h2 className="mb-3 text-lg font-bold">عمليات البيع والشراء</h2>
        <TransactionsTable transactions={data?.transactions ?? []} />
      </section>
      <section>
        <h2 className="mb-3 text-lg font-bold">حركات الخزنة</h2>
        <MovementsTable movements={data?.movements ?? []} />
      </section>
    </div>
  );
}
