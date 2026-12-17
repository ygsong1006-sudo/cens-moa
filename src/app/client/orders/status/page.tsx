import { requireClient } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { clientNav } from "@/lib/nav";
import { sizeLabel, formatDate, todayStr } from "@/lib/labels";
import { ProgressBadge } from "@/components/ProgressBadge";
import { isFeatureEnabled } from "@/lib/featureFlags";

export default async function ClientOrderStatusPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const session = await requireClient();
  const clientId = session.clientId!;
  const { from, to } = await searchParams;

  const fromDate = from ? new Date(from + "T00:00:00") : new Date(new Date().setHours(0, 0, 0, 0));
  const toDate = to ? new Date(to + "T23:59:59") : new Date(new Date().setHours(23, 59, 59, 999));

  const [orders, excelDownloadEnabled] = await Promise.all([
    prisma.order.findMany({
      where: { clientId, orderDate: { gte: fromDate, lte: toDate } },
      orderBy: { createdAt: "desc" },
    }),
    isFeatureEnabled("client.orders.status.excelDownload"),
  ]);

  return (
    <AppShell role="고객사" orgName={session.orgName} userName={session.name} navItems={clientNav} currentPath="/client/orders/status">
      <PageHeader title="주문현황" breadcrumb="주문관리 > 주문현황" />
      <div className="p-8 space-y-4">
        <form className="flex items-end gap-2">
          <div>
            <label className="block text-xs text-slate-500 mb-1">주문일자 From</label>
            <input type="date" name="from" defaultValue={from ?? todayStr()} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">To</label>
            <input type="date" name="to" defaultValue={to ?? todayStr()} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <button className="text-sm bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-4 py-2">조회</button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
            <p className="text-sm font-medium text-slate-700">주문 처리현황 ({orders.length}건)</p>
            {excelDownloadEnabled && (
              <a
                href={`/client/orders/status/download?from=${from ?? todayStr()}&to=${to ?? todayStr()}`}
                className="text-xs text-brand-navy hover:underline"
              >
                엑셀다운로드
              </a>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs">
                <tr>
                  <th className="px-3 py-2 text-left">주문일자</th>
                  <th className="px-3 py-2 text-left">주문번호</th>
                  <th className="px-3 py-2 text-left">받으시는분</th>
                  <th className="px-3 py-2 text-left">바코드번호</th>
                  <th className="px-3 py-2 text-left">송장번호</th>
                  <th className="px-3 py-2 text-left">택배사이즈 (신청/확정)</th>
                  <th className="px-3 py-2 text-left">진행현황</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => {
                  const showInvoice = o.printType === "DIRECT" || o.progress === "COLLECTED" || o.progress === "IN_TRANSIT" || o.progress === "DELIVERED";
                  return (
                    <tr key={o.id}>
                      <td className="px-3 py-2">{formatDate(o.orderDate)}</td>
                      <td className="px-3 py-2 font-mono">{o.orderNo}</td>
                      <td className="px-3 py-2">{o.recipientName}</td>
                      <td className="px-3 py-2">{o.barcodeNo ?? "-"}</td>
                      <td className="px-3 py-2">{showInvoice && o.invoiceNo ? o.invoiceNo : "-"}</td>
                      <td className="px-3 py-2">
                        {sizeLabel[o.requestedSize]}
                        {o.confirmedSize ? (
                          <span className="text-brand-navy font-medium"> / {sizeLabel[o.confirmedSize]}(확정)</span>
                        ) : (
                          <span className="text-slate-400"> / 미확정</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <ProgressBadge progress={o.progress} issueReason={o.issueReason} returnReason={o.returnReason} deliveredAt={o.deliveredAt} />
                      </td>
                    </tr>
                  );
                })}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      조건에 맞는 주문이 없습니다.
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
