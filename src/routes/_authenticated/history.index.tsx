import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { daysQuery, egp, formatDate, SHOP_NAME } from "@/lib/shop";
import { EmptyState } from "@/components/shop-ui";

export const Route = createFileRoute("/_authenticated/history/")({
  head: () => ({
    meta: [
      { title: `سجل الأيام — ${SHOP_NAME}` },
      { name: "description", content: "أرصدة الافتتاح والإغلاق لكل يوم" },
      { property: "og:title", content: `سجل الأيام — ${SHOP_NAME}` },
      { property: "og:description", content: "أرصدة الافتتاح والإغلاق لكل يوم" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(daysQuery()),
  component: HistoryPage,
});

function HistoryPage() {
  const { data } = useSuspenseQuery(daysQuery());
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">سجل الأيام</h1>
      {data.length === 0 ? <EmptyState text="لا توجد أيام مسجلة بعد" /> : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted text-muted-foreground">
              <tr>
                <th className="p-3 text-start">التاريخ</th>
                <th className="p-3 text-start">الافتتاح</th>
                <th className="p-3 text-start">المبيعات</th>
                <th className="p-3 text-start">المشتريات</th>
                <th className="p-3 text-start">إضافات</th>
                <th className="p-3 text-start">خصومات</th>
                <th className="p-3 text-start">الإغلاق</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.id} className="border-t hover:bg-muted/50">
                  <td className="p-3 whitespace-nowrap">
                    <Link to="/history/$date" params={{ date: d.business_date }} className="font-semibold text-primary underline-offset-4 hover:underline">
                      {formatDate(d.business_date)}
                    </Link>
                  </td>
                  <td className="p-3 whitespace-nowrap tabular-nums">{egp(d.opening_balance)}</td>
                  <td className="p-3 whitespace-nowrap tabular-nums text-success">{egp(d.total_sales)}</td>
                  <td className="p-3 whitespace-nowrap tabular-nums text-destructive">{egp(d.total_purchases)}</td>
                  <td className="p-3 whitespace-nowrap tabular-nums">{egp(d.total_additions)}</td>
                  <td className="p-3 whitespace-nowrap tabular-nums">{egp(d.total_deductions)}</td>
                  <td className="p-3 whitespace-nowrap font-bold tabular-nums">{egp(d.closing_balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
