import { requireOperator } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { operatorNav } from "@/lib/nav";
import { formatWon } from "@/lib/labels";

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
function startOfMonth() {
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

export default async function OperatorDashboardPage() {
  const session = await requireOperator();

  const [
    todayInboundOk,
    todayShipped,
    waitingShip,
    monthInboundOk,
    monthShipped,
    recentBillings,
    pendingClients,
    pendingDrivers,
    unconfirmedOrders,
  ] = await Promise.all([
    prisma.order.count({ where: { collectedAt: { gte: startOfToday() } } }),
    prisma.order.count({ where: { deliveredAt: { gte: startOfToday() } } }),
    prisma.order.count({ where: { progress: "COLLECTING" } }),
    prisma.order.count({ where: { collectedAt: { gte: startOfMonth() } } }),
    prisma.order.count({ where: { deliveredAt: { gte: startOfMonth() } } }),
    prisma.clientBilling.findMany({ orderBy: { requestedAt: "desc" }, take: 5, include: { client: true } }),
    prisma.user.count({ where: { role: "CLIENT", status: "PENDING" } }),
    prisma.user.count({ where: { role: "DRIVER", status: "PENDING" } }),
    prisma.order.count({ where: { progress: "REGISTERED" } }),
  ]);

  const priceRows = await prisma.sizePriceTable.findMany();
  const avgPrice = priceRows.length > 0 ? Math.round(priceRows.reduce((s, r) => s + r.basePrice, 0) / priceRows.length) : 0;

  return (
    <AppShell role="운영자" orgName={session.orgName} userName={session.name} navItems={operatorNav} currentPath="/operator/dashboard">
      <PageHeader title="Dashboard" breadcrumb="택배사(센터스토어)" />
      <div className="p-8 space-y-6">
        {(pendingClients > 0 || pendingDrivers > 0 || unconfirmedOrders > 0) && (
          <div className="bg-white rounded-2xl border border-amber-200 p-5">
            <p className="text-sm font-medium text-slate-700 mb-3">처리 필요 (고객용 웹 / 수거기사 앱 연동 현황)</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <a
                href="/operator/orders?unconfirmed=1"
                className={`rounded-xl p-3 border transition ${unconfirmedOrders > 0 ? "border-amber-200 bg-amber-50 hover:bg-amber-100" : "border-slate-100 bg-slate-50"}`}
              >
                <p className="text-xs text-slate-500 mb-1">집화확정 대기 주문 (고객 등록, 지난 주문 포함)</p>
                <p className={`text-xl font-bold ${unconfirmedOrders > 0 ? "text-amber-700" : "text-slate-400"}`}>{unconfirmedOrders}건</p>
              </a>
              <a
                href="/operator/accounts?status=pending&role=CLIENT"
                className={`rounded-xl p-3 border transition ${pendingClients > 0 ? "border-amber-200 bg-amber-50 hover:bg-amber-100" : "border-slate-100 bg-slate-50"}`}
              >
                <p className="text-xs text-slate-500 mb-1">고객사 계정 승인 대기</p>
                <p className={`text-xl font-bold ${pendingClients > 0 ? "text-amber-700" : "text-slate-400"}`}>{pendingClients}건</p>
              </a>
              <a
                href="/operator/accounts?status=pending&role=DRIVER"
                className={`rounded-xl p-3 border transition ${pendingDrivers > 0 ? "border-amber-200 bg-amber-50 hover:bg-amber-100" : "border-slate-100 bg-slate-50"}`}
              >
                <p className="text-xs text-slate-500 mb-1">수거기사 계정 승인 대기</p>
                <p className={`text-xl font-bold ${pendingDrivers > 0 ? "text-amber-700" : "text-slate-400"}`}>{pendingDrivers}건</p>
              </a>
            </div>
            <p className="text-xs text-slate-400 mt-3">
              * 고객이 등록한 주문은 여기서 &lsquo;집화확정&rsquo;(진행현황을 집화중으로 변경) 해야 수거기사 앱에 노출됩니다.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-sm font-medium text-slate-500 mb-4">오늘의 집화/배송현황</p>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-slate-400 mb-1">집화완료</p>
                <p className="text-2xl font-bold text-slate-800">{todayInboundOk}건</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 mb-1">집화중</p>
                <p className="text-2xl font-bold text-amber-600">{waitingShip}건</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 mb-1">배송완료</p>
                <p className="text-2xl font-bold text-brand-navy">{todayShipped}건</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-sm font-medium text-slate-500 mb-4">월간 집화/배송현황</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-400 mb-1">집화완료</p>
                <p className="text-2xl font-bold text-slate-800">{monthInboundOk}건</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 mb-1">배송완료</p>
                <p className="text-2xl font-bold text-brand-navy">{monthShipped}건</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-sm font-medium text-slate-500 mb-4">오늘의 택배비(예상)</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-400 mb-1">배송건수</p>
                <p className="text-2xl font-bold text-slate-800">{todayShipped}건</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 mb-1">예상택배비</p>
                <p className="text-2xl font-bold text-brand-navy">{formatWon(todayShipped * avgPrice)}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <p className="text-sm font-medium text-slate-500 mb-4">월간 택배비(예상)</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-400 mb-1">배송건수</p>
                <p className="text-2xl font-bold text-slate-800">{monthShipped}건</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 mb-1">예상택배비</p>
                <p className="text-2xl font-bold text-brand-navy">{formatWon(monthShipped * avgPrice)}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-500 mb-3">게시판</p>
          {recentBillings.length === 0 ? (
            <p className="text-sm text-slate-400">최근 활동이 없습니다.</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {recentBillings.map((b) => (
                <li key={b.id} className="text-slate-600">
                  [정산] {b.client.name}사 {b.targetMonth} 정산 {formatWon(b.amount)} —{" "}
                  {b.status === "REQUESTED" ? "신청됨" : b.status === "APPROVED" ? "승인 완료" : "반송됨"}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </AppShell>
  );
}
