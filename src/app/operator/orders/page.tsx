import { requireOperator } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { operatorNav } from "@/lib/nav";
import { todayStr, formatDate } from "@/lib/labels";
import { OrderProcessTable } from "@/components/OrderProcessTable";
import { OrderDateFilter } from "@/components/OrderDateFilter";
import { AlertBanner } from "@/components/AlertBanner";
import { isFeatureEnabled } from "@/lib/featureFlags";
import {
  confirmDispatchAction,
  scanCollectAction,
  registerIssueAction,
  clearIssueAction,
  advanceShippingAction,
  clearReturnAction,
  printOrderAction,
  reprintSpecificLabelAction,
} from "./actions";

export default async function OperatorOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; today?: string; client?: string; unconfirmed?: string; error?: string }>;
}) {
  const session = await requireOperator();
  const { from, to, today, client, unconfirmed, error } = await searchParams;

  const onlyUnconfirmed = unconfirmed === "1";
  const useToday = !onlyUnconfirmed && (today === "1" || (!from && !to && !today));
  const fromDate = useToday ? new Date(todayStr() + "T00:00:00") : new Date((from ?? todayStr()) + "T00:00:00");
  const toDate = useToday ? new Date(todayStr() + "T23:59:59") : new Date((to ?? todayStr()) + "T23:59:59");

  // "미확정만 보기"는 날짜와 무관하게 아직 집화지시 전(REGISTERED)인 주문 전체를 보여줌 —
  // Dashboard의 "집화확정 대기 주문" 건수(오늘 이전 건 포함)와 정확히 일치시키기 위함
  const orders = await prisma.order.findMany({
    where: {
      ...(onlyUnconfirmed ? { progress: "REGISTERED" } : { orderDate: { gte: fromDate, lte: toDate } }),
      ...(client ? { client: { name: { contains: client } } } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: { client: true, sender: true, labels: { select: { invoiceNo: true, barcodeNo: true } } },
    take: 300,
  });

  const scanEnabled = await isFeatureEnabled("operator.orders.scan");

  const rows = orders.map((o) => ({
    id: o.id,
    clientName: o.client.name,
    orderNo: o.orderNo,
    orderDate: formatDate(o.orderDate),
    senderNameSnapshot: o.senderNameSnapshot,
    senderAddress: o.sender?.address ?? null,
    senderPhone: o.sender?.phone ?? null,
    quantity: o.quantity,
    requestedSize: o.requestedSize,
    confirmedSize: o.confirmedSize,
    printType: o.printType,
    printStatus: o.printStatus,
    barcodeNo: o.barcodeNo,
    invoiceNo: o.invoiceNo,
    labelCodes: o.labels.map((l) => l.invoiceNo || l.barcodeNo).filter((c): c is string => !!c),
    progress: o.progress,
    issueReason: o.issueReason,
    returnReason: o.returnReason,
  }));

  return (
    <AppShell role="운영자" orgName={session.orgName} userName={session.name} navItems={operatorNav} currentPath="/operator/orders">
      <PageHeader title="주문처리" breadcrumb="주문관리 > 주문처리" />
      <div className="p-8 space-y-4">
        <form className="bg-white rounded-2xl border border-slate-200 p-4 flex items-end gap-3 flex-wrap">
          <OrderDateFilter from={from ?? todayStr()} to={to ?? todayStr()} useToday={useToday} unconfirmed={onlyUnconfirmed} />
          <div>
            <label className="block text-xs text-slate-500 mb-1">고객명</label>
            <input name="client" defaultValue={client ?? ""} placeholder="고객사명" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <button className="text-sm bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-4 py-2">조회</button>
        </form>

        <AlertBanner message={error} />
        <p className="text-sm text-slate-500">조회 결과 {rows.length}건</p>

        <OrderProcessTable
          orders={rows}
          confirmDispatchAction={confirmDispatchAction}
          scanCollectAction={scanCollectAction}
          registerIssueAction={registerIssueAction}
          clearIssueAction={clearIssueAction}
          advanceShippingAction={advanceShippingAction}
          clearReturnAction={clearReturnAction}
          printOrderAction={printOrderAction}
          reprintSpecificLabelAction={reprintSpecificLabelAction}
          scanEnabled={scanEnabled}
        />

        <p className="text-xs text-slate-400">
          * 집화지시 체크는 기본적으로 &lsquo;수거기사관리&rsquo;에서 고객사별 배정된 기사에게 적용됩니다. 이슈등록된 주문은 자동으로 집화지시 대상에서 제외됩니다.
          운영사 출력/재출력은 위탁·직접출력 구분 없이 항상 CJ대한통운 실제 운송장번호가 부여됩니다(바코드는 고객사 화면 전용). &lsquo;미확정만 보기&rsquo;는 날짜와 무관하게 아직 집화지시 전인 주문 전체를 보여줍니다.
        </p>
      </div>
    </AppShell>
  );
}
