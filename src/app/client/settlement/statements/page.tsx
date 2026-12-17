import { requireClient } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { clientNav } from "@/lib/nav";
import { formatWon, formatDate } from "@/lib/labels";

function currentMonthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default async function ClientSettlementStatementsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; thisMonth?: string }>;
}) {
  const session = await requireClient();
  const clientId = session.clientId!;
  const { from, to, thisMonth } = await searchParams;

  // "금월자 조회" 체크 시 From-To 범위를 무시하고 이번 달 하나만 조회함
  const useThisMonth = thisMonth === "1";
  const fromMonth = useThisMonth ? currentMonthStr() : from ?? currentMonthStr();
  const toMonth = useThisMonth ? currentMonthStr() : to ?? currentMonthStr();

  // 센터스토어가 확정(정산확정)해서 발송한 정산서만 — 상태가 APPROVED인 것
  const statements = await prisma.clientBilling.findMany({
    where: {
      clientId,
      status: "APPROVED",
      targetMonth: { gte: fromMonth, lte: toMonth },
    },
    orderBy: { targetMonth: "desc" },
  });

  return (
    <AppShell role="고객사" orgName={session.orgName} userName={session.name} navItems={clientNav} currentPath="/client/settlement/statements">
      <PageHeader title="정산서 관리" breadcrumb="정산관리 > 정산서 관리" />
      <div className="p-8 space-y-4">
        <form className="bg-white rounded-2xl border border-slate-200 p-4 flex items-end gap-3 flex-wrap">
          <div>
            <label className="block text-xs text-slate-500 mb-1">From</label>
            <input type="month" name="from" defaultValue={fromMonth} disabled={useThisMonth} className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">To</label>
            <input type="month" name="to" defaultValue={toMonth} disabled={useThisMonth} className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400" />
          </div>
          <label className="flex items-center gap-1.5 text-sm text-slate-600 pb-2">
            <input type="checkbox" name="thisMonth" value="1" defaultChecked={useThisMonth} />
            금월자 조회
          </label>
          <button className="text-sm bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-4 py-2">조회</button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-3 py-2 text-left">정산월</th>
                <th className="px-3 py-2 text-right">정상 수량</th>
                <th className="px-3 py-2 text-right">반품 수량</th>
                <th className="px-3 py-2 text-right">조정금액</th>
                <th className="px-3 py-2 text-right">정산금액</th>
                <th className="px-3 py-2 text-left">확정일시</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {statements.map((s) => (
                <tr key={s.id}>
                  <td className="px-3 py-2 font-medium">{s.targetMonth}</td>
                  <td className="px-3 py-2 text-right">{s.qtyNormal}</td>
                  <td className="px-3 py-2 text-right">{s.qtyReturn}</td>
                  <td className="px-3 py-2 text-right">{s.adjustAmount ? formatWon(s.adjustAmount) : "-"}</td>
                  <td className="px-3 py-2 text-right font-medium text-brand-navy">{formatWon(s.amount + s.adjustAmount)}</td>
                  <td className="px-3 py-2 text-xs text-slate-500">{s.settledAt ? formatDate(s.settledAt) : "-"}</td>
                </tr>
              ))}
              {statements.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    해당 기간에 확정된 정산서가 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-400">
          * 여기 표시되는 정산서는 센터스토어가 월별로 확정(정산확정)해 발송한 내역입니다. 확정 전 예상 금액은 &lsquo;정산예정금액&rsquo; 메뉴에서 확인하세요.
        </p>
      </div>
    </AppShell>
  );
}
