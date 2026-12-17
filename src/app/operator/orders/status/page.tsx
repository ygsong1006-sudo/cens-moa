import { requireOperator } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { operatorNav } from "@/lib/nav";
import { sizeLabel, todayStr, formatDate } from "@/lib/labels";
import { OrderStatusDetail } from "@/components/OrderStatusDetail";
import { isFeatureEnabled } from "@/lib/featureFlags";
import type { SizeCode } from "@prisma/client";

const SIZES: SizeCode[] = ["XS", "S", "M", "L1", "L2", "IRREGULAR"];

export default async function OperatorOrderStatusPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; client?: string; orderNo?: string }>;
}) {
  const session = await requireOperator();
  const { from, to, client, orderNo } = await searchParams;

  const fromDate = new Date((from ?? todayStr()) + "T00:00:00");
  const toDate = new Date((to ?? todayStr()) + "T23:59:59");

  const orders = await prisma.order.findMany({
    where: {
      orderDate: { gte: fromDate, lte: toDate },
      ...(client ? { client: { name: { contains: client } } } : {}),
      ...(orderNo ? { orderNo: { contains: orderNo } } : {}),
    },
    include: { client: true },
    orderBy: { orderDate: "asc" },
  });
  const excelDownloadEnabled = await isFeatureEnabled("operator.orders.status.excelDownload");

  type GroupRow = {
    key: string;
    clientName: string;
    day: string;
    counts: Record<string, number>;
    detail: { id: string; orderNo: string; orderDate: string; collectedAt: string | null; size: string; progress: string; deliveredAt: string | null }[];
  };
  const groups = new Map<string, GroupRow>();
  for (const o of orders) {
    const day = formatDate(o.orderDate);
    const key = `${o.clientId}__${day}`;
    if (!groups.has(key)) {
      groups.set(key, { key, clientName: o.client.name, day, counts: Object.fromEntries(SIZES.map((s) => [s, 0])), detail: [] });
    }
    const g = groups.get(key)!;
    g.counts[o.requestedSize] += o.quantity;
    g.detail.push({
      id: o.id,
      orderNo: o.orderNo,
      orderDate: o.orderDate.toISOString(),
      collectedAt: o.collectedAt ? o.collectedAt.toISOString() : null,
      size: o.confirmedSize ?? o.requestedSize,
      progress: o.progress,
      deliveredAt: o.deliveredAt ? o.deliveredAt.toISOString() : null,
    });
  }
  const rows = [...groups.values()].sort((a, b) => (a.day === b.day ? a.clientName.localeCompare(b.clientName) : a.day.localeCompare(b.day)));

  const qs = new URLSearchParams({ from: from ?? todayStr(), to: to ?? todayStr(), client: client ?? "", orderNo: orderNo ?? "" }).toString();

  return (
    <AppShell role="운영자" orgName={session.orgName} userName={session.name} navItems={operatorNav} currentPath="/operator/orders/status">
      <PageHeader title="주문현황" breadcrumb="주문관리 > 주문현황" />
      <div className="p-8 space-y-4">
        <form className="bg-white rounded-2xl border border-slate-200 p-4 flex items-end gap-3 flex-wrap">
          <div>
            <label className="block text-xs text-slate-500 mb-1">From</label>
            <input type="date" name="from" defaultValue={from ?? todayStr()} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">To</label>
            <input type="date" name="to" defaultValue={to ?? todayStr()} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">고객명</label>
            <input name="client" defaultValue={client ?? ""} placeholder="고객사명" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">주문번호</label>
            <input name="orderNo" defaultValue={orderNo ?? ""} placeholder="주문번호" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <button className="text-sm bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-4 py-2">조회</button>
          {excelDownloadEnabled && (
            <a href={`/operator/orders/status/download?${qs}`} className="text-sm bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-4 py-2">
              엑셀다운로드
            </a>
          )}
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs">
                <tr>
                  <th className="px-3 py-2 text-left">고객명</th>
                  <th className="px-3 py-2 text-left">주문일자</th>
                  {SIZES.map((s) => (
                    <th key={s} className="px-3 py-2 text-right">
                      {sizeLabel[s]}
                    </th>
                  ))}
                  <th className="px-3 py-2 text-left">주문상세</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.key}>
                    <td className="px-3 py-2 whitespace-nowrap">{r.clientName}</td>
                    <td className="px-3 py-2">{r.day}</td>
                    {SIZES.map((s) => (
                      <td key={s} className="px-3 py-2 text-right">
                        {r.counts[s] || "-"}
                      </td>
                    ))}
                    <td className="px-3 py-2">
                      <OrderStatusDetail orders={r.detail} />
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={SIZES.length + 3} className="px-4 py-8 text-center text-slate-400">
                      조회된 주문이 없습니다.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
