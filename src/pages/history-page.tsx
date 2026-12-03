import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { daysQuery, egp, formatDate } from "@/lib/shop";
import { EmptyState } from "@/components/shop-ui";
import { PageSpinner } from "@/components/page-spinner";

export function HistoryPage() {
  const { data, isLoading } = useQuery(daysQuery());

  if (isLoading) return <PageSpinner />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">سجل الأيام</h1>
      {!data || data.length === 0 ? (
        <EmptyState text="لا توجد أيام مسجلة بعد" />
      ) : (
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
                    <Link
                      to={`/history/${d.business_date}`}
                      className="font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      {formatDate(d.business_date)}
                    </Link>
                  </td>
                  <td className="p-3 whitespace-nowrap tabular-nums">{egp(d.opening_balance)}</td>
                  <td className="p-3 whitespace-nowrap tabular-nums text-success">
                    {egp(d.total_sales)}
                  </td>
                  <td className="p-3 whitespace-nowrap tabular-nums text-destructive">
                    {egp(d.total_purchases)}
                  </td>
                  <td className="p-3 whitespace-nowrap tabular-nums">{egp(d.total_additions)}</td>
                  <td className="p-3 whitespace-nowrap tabular-nums">{egp(d.total_deductions)}</td>
                  <td className="p-3 whitespace-nowrap font-bold tabular-nums">
                    {egp(d.closing_balance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
