import { requireOperator } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { operatorNav } from "@/lib/nav";
import { registerModeLabel, rangeTypeLabel } from "@/lib/labels";
import { remainingQty } from "@/lib/invoiceRange";
import { AlertBanner } from "@/components/AlertBanner";
import { addInvoiceRangeAction, deleteInvoiceRangeAction } from "./actions";

export default async function OperatorInvoiceRangesPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const session = await requireOperator();
  const { error } = await searchParams;

  const [couriers, ranges] = await Promise.all([
    prisma.courierProvider.findMany({ orderBy: { name: "asc" } }),
    prisma.courierInvoiceRange.findMany({ include: { courier: true }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <AppShell role="운영자" orgName={session.orgName} userName={session.name} navItems={operatorNav} currentPath="/operator/invoice-ranges">
      <PageHeader title="기준정보 - 운송장대역관리" breadcrumb="기준정보 > 운송장대역관리" />
      <div className="p-8 space-y-6">
        <AlertBanner message={error} />
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-700 mb-3">운송장 대역 등록</p>
          <form action={addInvoiceRangeAction} className="space-y-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">택배사</label>
                <select name="courierId" required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  {couriers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">계약코드</label>
                <input name="contractCode" required placeholder="예: CN-2024-001" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">등록방식</label>
                <select name="registerMode" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  <option value="DIRECT">직접등록</option>
                  <option value="API_AUTO">API 자동수신</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">대역구분</label>
                <select name="rangeType" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  <option value="NORMAL">일반 대역</option>
                  <option value="GUARANTEED">도착보장 대역</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">시작번호</label>
                <input name="startNo" required maxLength={13} placeholder="숫자 최대 13자리" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">종료번호</label>
                <input name="endNo" required maxLength={13} placeholder="숫자 최대 13자리" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
            </div>
            <button type="submit" className="bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-4 py-2 text-sm font-medium">
              대역 추가
            </button>
          </form>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100">
            <p className="text-sm font-medium text-slate-700">등록된 대역 현황</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs">
                <tr>
                  <th className="px-3 py-2 text-left">택배사</th>
                  <th className="px-3 py-2 text-left">배송유형</th>
                  <th className="px-3 py-2 text-left">계약코드</th>
                  <th className="px-3 py-2 text-left">시작번호</th>
                  <th className="px-3 py-2 text-left">종료번호</th>
                  <th className="px-3 py-2 text-left">현재운송장번호</th>
                  <th className="px-3 py-2 text-right">잔여수량</th>
                  <th className="px-3 py-2 text-left">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ranges.map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2">{r.courier.name}</td>
                    <td className="px-3 py-2">
                      {rangeTypeLabel[r.rangeType]}
                      <span className="text-[10px] text-slate-400 block">{registerModeLabel[r.registerMode]}</span>
                    </td>
                    <td className="px-3 py-2 font-mono">{r.contractCode}</td>
                    <td className="px-3 py-2 font-mono">{r.startNo}</td>
                    <td className="px-3 py-2 font-mono">{r.endNo}</td>
                    <td className="px-3 py-2 font-mono">{r.currentNo ?? "-"}</td>
                    <td className="px-3 py-2 text-right">{remainingQty(r.startNo, r.endNo, r.issuedCount).toLocaleString()}</td>
                    <td className="px-3 py-2">
                      <form action={deleteInvoiceRangeAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="text-xs text-brand-red hover:underline">
                          삭제
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
                {ranges.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                      등록된 운송장 대역이 없습니다.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        <p className="text-xs text-slate-400">
          * 직접출력(운송장번호) 송장출력 시 등록된 대역에서 순서대로 번호가 발급·소진됩니다. 사용 가능한 대역이 없으면 임시 번호로 발급되니 잔여수량을 확인해 주세요.
        </p>
      </div>
    </AppShell>
  );
}
