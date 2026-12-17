import { requireClient } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { clientNav } from "@/lib/nav";
import { sizeLabel, formatWon, formatDate } from "@/lib/labels";
import { SettlementDetailModal, type SettlementDetailRow } from "@/components/SettlementDetailModal";
import { isFeatureEnabled } from "@/lib/featureFlags";
import type { SizeCode } from "@prisma/client";

const SIZES: SizeCode[] = ["XS", "S", "M", "L1", "L2", "IRREGULAR"];

function firstOfMonthStr() {
  const d = new Date();
  d.setDate(1);
  return d.toISOString().slice(0, 10);
}
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export default async function ClientSettlementPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; senderId?: string }>;
}) {
  const session = await requireClient();
  const clientId = session.clientId!;
  const { from, to, senderId } = await searchParams;

  const senders = await prisma.sender.findMany({ where: { clientId }, orderBy: { isDefault: "desc" } });
  const excelDownloadEnabled = await isFeatureEnabled("client.settlement.excelDownload");
  // 기본값은 "전체" — 발송인이 여러 개인 고객사가 기본 발송인만 보고 실적을 과소 확인하는 것을 방지
  const defaultSenderId = senderId ?? "";

  const fromDate = new Date((from ?? firstOfMonthStr()) + "T00:00:00");
  const toDate = new Date((to ?? todayStr()) + "T23:59:59");

  const priceRows = await prisma.sizePriceTable.findMany({ where: { clientId } });
  const priceMap = Object.fromEntries(priceRows.map((r) => [r.sizeCode, r.basePrice])) as Record<string, number>;

  const orders = await prisma.order.findMany({
    where: {
      clientId,
      collectedAt: { gte: fromDate, lte: toDate, not: null },
      confirmedSize: { not: null },
      progress: { not: "RETURNED" },
      ...(defaultSenderId ? { senderId: defaultSenderId } : {}),
    },
  });

  // 발송일자(집화일) 단위로 사이즈별 수량 집계 + 상세보기용 주문별 내역 — 그룹 키는 다운로드
  // 링크/조회에 그대로 쓸 수 있도록 ISO 날짜(YYYY-MM-DD)로 두고, 화면 표시만 formatDate로 변환함
  const byDay = new Map<string, Record<string, number>>();
  const detailByDay = new Map<string, SettlementDetailRow[]>();
  for (const o of orders) {
    const day = o.collectedAt!.toISOString().slice(0, 10);
    if (!byDay.has(day)) byDay.set(day, Object.fromEntries(SIZES.map((s) => [s, 0])));
    byDay.get(day)![o.confirmedSize!] += 1;

    if (!detailByDay.has(day)) detailByDay.set(day, []);
    detailByDay.get(day)!.push({
      orderNo: o.orderNo,
      invoiceNo: o.invoiceNo,
      barcodeNo: o.barcodeNo,
      senderName: o.senderNameSnapshot,
      recipientName: o.recipientName,
      size: o.confirmedSize!,
      amount: priceMap[o.confirmedSize!] ?? 0,
    });
  }
  const days = Array.from(byDay.keys()).sort();

  const totalBySize: Record<string, number> = Object.fromEntries(SIZES.map((s) => [s, 0]));
  let grandTotalAmount = 0;

  const rows = days.map((day) => {
    const counts = byDay.get(day)!;
    let amount = 0;
    SIZES.forEach((s) => {
      totalBySize[s] += counts[s];
      amount += counts[s] * (priceMap[s] ?? 0);
    });
    grandTotalAmount += amount;
    return { day, counts, amount };
  });

  return (
    <AppShell role="고객사" orgName={session.orgName} userName={session.name} navItems={clientNav} currentPath="/client/settlement">
      <PageHeader title="정산예정금액" breadcrumb="정산관리 > 정산예정금액" />
      <div className="p-8 space-y-4">
        <form className="flex items-end gap-2">
          <div>
            <label className="block text-xs text-slate-500 mb-1">발송일자 From</label>
            <input type="date" name="from" defaultValue={from ?? firstOfMonthStr()} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">To</label>
            <input type="date" name="to" defaultValue={to ?? todayStr()} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">발송인</label>
            <select name="senderId" defaultValue={defaultSenderId} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="">전체</option>
              {senders.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                  {s.isDefault ? " (기본)" : ""}
                </option>
              ))}
            </select>
          </div>
          <button className="text-sm bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-4 py-2">조회</button>
          {excelDownloadEnabled && (
            <a
              href={`/client/settlement/download?from=${from ?? firstOfMonthStr()}&to=${to ?? todayStr()}&senderId=${defaultSenderId}`}
              className="text-sm bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-4 py-2"
            >
              엑셀다운로드
            </a>
          )}
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs">
                <tr>
                  <th className="px-3 py-2 text-left">발송일자</th>
                  {SIZES.map((s) => (
                    <th key={s} className="px-3 py-2 text-right">{sizeLabel[s]}</th>
                  ))}
                  <th className="px-3 py-2 text-right">예상금액</th>
                  <th className="px-3 py-2 text-left">상세</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.day}>
                    <td className="px-3 py-2">{formatDate(r.day)}</td>
                    {SIZES.map((s) => (
                      <td key={s} className="px-3 py-2 text-right">{r.counts[s] || "-"}</td>
                    ))}
                    <td className="px-3 py-2 text-right font-medium text-brand-navy">{formatWon(r.amount)}</td>
                    <td className="px-3 py-2">
                      <SettlementDetailModal day={r.day} dayLabel={formatDate(r.day)} rows={detailByDay.get(r.day) ?? []} />
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={SIZES.length + 3} className="px-4 py-8 text-center text-slate-400">
                      조건에 맞는 집화 실적이 없습니다.
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className="bg-brand-surface font-semibold">
                  <td className="px-3 py-2">합계</td>
                  {SIZES.map((s) => (
                    <td key={s} className="px-3 py-2 text-right">{totalBySize[s]}</td>
                  ))}
                  <td className="px-3 py-2 text-right text-brand-navy">{formatWon(grandTotalAmount)}</td>
                  <td className="px-3 py-2"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
        <p className="text-xs text-slate-400">
          * 예상금액 = 확정 사이즈 × 계약판가. 실제 정산은 센터스토어 청구 절차를 통해 최종 확정됩니다.
        </p>
      </div>
    </AppShell>
  );
}
