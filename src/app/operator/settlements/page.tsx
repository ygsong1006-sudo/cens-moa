import { requireOperator } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { operatorNav } from "@/lib/nav";
import { SIZES, computeEffectiveSettlementRows, computeReturnSummary, getIssueOrders, getManualSettlementItems } from "@/lib/settlement";
import { SettlementTable } from "@/components/SettlementTable";
import { ManualSettlementPanel } from "@/components/ManualSettlementPanel";
import { ErrorBanner } from "@/components/ErrorBanner";
import { getFeatureFlags } from "@/lib/featureFlags";
import { confirmSettlementAction, addManualSettlementItemAction, deleteManualSettlementItemAction } from "./actions";

function currentMonthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default async function OperatorSettlementsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; client?: string; error?: string }>;
}) {
  const session = await requireOperator();
  const { month, client, error } = await searchParams;
  const targetMonth = month ?? currentMonthStr();

  const fromDate = new Date(`${targetMonth}-01T00:00:00`);
  const toDate = new Date(fromDate);
  toDate.setMonth(toDate.getMonth() + 1);
  toDate.setDate(0);
  toDate.setHours(23, 59, 59, 999);

  const [{ rows, confirmedAt: confirmedClients }, returnRows, issueOrders, manualItems, clients, flags] = await Promise.all([
    computeEffectiveSettlementRows(fromDate, toDate, targetMonth, client || undefined),
    computeReturnSummary(fromDate, toDate, client || undefined),
    getIssueOrders(fromDate, toDate, client || undefined),
    getManualSettlementItems(targetMonth, client || undefined),
    prisma.clientCompany.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    getFeatureFlags(["operator.settlements.manualEntry", "operator.settlements.statementPrint", "operator.settlements.excelDownload"]),
  ]);

  const totalBySize: Record<string, number> = Object.fromEntries(SIZES.map((s) => [s, 0]));
  let grandTotal = 0;
  for (const r of rows) {
    SIZES.forEach((s) => (totalBySize[s] += r.counts[s]));
    grandTotal += r.amount;
  }

  return (
    <AppShell role="운영자" orgName={session.orgName} userName={session.name} navItems={operatorNav} currentPath="/operator/settlements">
      <PageHeader title="정산관리" breadcrumb="정산관리" />
      <div className="p-8 space-y-4">
        <ErrorBanner message={error} />
        <form className="bg-white rounded-2xl border border-slate-200 p-4 flex items-end gap-3 flex-wrap">
          <div>
            <label className="block text-xs text-slate-500 mb-1">정산월</label>
            <input type="month" name="month" defaultValue={targetMonth} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">고객명</label>
            <input name="client" defaultValue={client ?? ""} placeholder="전체" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <button className="text-sm bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-4 py-2">조회</button>
          {flags["operator.settlements.excelDownload"] && (
            <a
              href={`/operator/settlements/download?month=${targetMonth}&client=${encodeURIComponent(client ?? "")}`}
              className="text-sm bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-4 py-2"
            >
              엑셀다운로드
            </a>
          )}
        </form>

        <p className="text-sm font-medium text-slate-700">일반정산</p>
        <SettlementTable
          rows={rows}
          returnRows={returnRows}
          totalBySize={totalBySize}
          grandTotal={grandTotal}
          month={targetMonth}
          confirmedClients={confirmedClients}
          confirmSettlementAction={confirmSettlementAction}
          statementPrintEnabled={flags["operator.settlements.statementPrint"]}
        />

        <ManualSettlementPanel
          clients={clients}
          month={targetMonth}
          issueOrders={issueOrders}
          manualItems={manualItems}
          addManualSettlementItemAction={addManualSettlementItemAction}
          deleteManualSettlementItemAction={deleteManualSettlementItemAction}
          manualEntryEnabled={flags["operator.settlements.manualEntry"]}
        />

        <p className="text-xs text-slate-400">
          * 정산금액 = 집화완료일 기준, 확정사이즈 × 고객사별 계약판가(고객관리에서 설정). 반품 처리된 건은 제외됩니다. VAT 별도.
          &lsquo;정산확정&rsquo;을 누르면 이 시점의 수량/금액이 저장되어, 이후 주문 데이터가 바뀌어도 확정된 정산액은 변하지 않습니다.
          확정 이후 같은 날짜에 추가로 집화완료된 주문은 위 표에 새로운 미확정 행으로 계속 표시되니 다시 선택해 확정해 주세요.
          미확정 수기정산 항목은 해당 고객사를 다음에 정산확정할 때 조정금액에 함께 반영됩니다.
        </p>
      </div>
    </AppShell>
  );
}
