import { requireDriver } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { DriverShell } from "@/components/DriverShell";
import { sizeLabel, formatDate } from "@/lib/labels";

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export default async function DriverHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const session = await requireDriver();
  const { from, to } = await searchParams;

  const fromDate = new Date((from ?? todayStr()) + "T00:00:00");
  const toDate = new Date((to ?? todayStr()) + "T23:59:59");

  const orders = await prisma.order.findMany({
    where: {
      collectedAt: { gte: fromDate, lte: toDate, not: null },
      // 본인이 집화한 실적만 — 필터가 없으면 다른 기사가 처리한 건까지 합산되어 실적/정산 근거로
      // 신뢰할 수 없게 됨. 슈퍼관리자는 확인 목적상 전체를 계속 볼 수 있게 예외를 둠.
      ...(session.role === "SUPER_ADMIN" ? {} : { collectedByDriverId: session.userId }),
    },
    include: { client: true },
    orderBy: { collectedAt: "desc" },
  });

  const byClient = new Map<string, { name: string; counts: Map<string, number>; total: number }>();
  for (const o of orders) {
    if (!byClient.has(o.clientId)) byClient.set(o.clientId, { name: o.client.name, counts: new Map(), total: 0 });
    const entry = byClient.get(o.clientId)!;
    const size = o.confirmedSize ?? o.requestedSize;
    entry.counts.set(size, (entry.counts.get(size) ?? 0) + o.quantity);
    entry.total += o.quantity;
  }
  const rows = [...byClient.values()].sort((a, b) => a.name.localeCompare(b.name));
  const grandTotal = rows.reduce((sum, r) => sum + r.total, 0);

  return (
    <DriverShell userName={session.name} currentPath="/driver/history">
      <div className="p-4 space-y-3">
        <p className="text-sm font-bold text-brand-navy">집화현황</p>

        <form className="bg-white rounded-2xl border border-slate-200 p-3 flex items-end gap-2 flex-wrap">
          <div>
            <label className="block text-xs text-slate-500 mb-1">From</label>
            <input type="date" name="from" defaultValue={from ?? todayStr()} className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">To</label>
            <input type="date" name="to" defaultValue={to ?? todayStr()} className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
          </div>
          <button className="text-sm bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-3 py-1.5">조회</button>
        </form>

        <p className="text-xs text-slate-400">총 {grandTotal}건 · 고객사 {rows.length}곳</p>

        {rows.map((r) => (
          <div key={r.name} className="bg-white rounded-2xl border border-slate-200 p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-800">{r.name}</p>
              <span className="text-xs text-slate-400">{r.total}건</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[...r.counts.entries()]
                .filter(([, qty]) => qty > 0)
                .map(([size, qty]) => (
                  <span key={size} className="text-xs bg-slate-100 rounded-full px-2 py-0.5 text-slate-600">
                    {sizeLabel[size] ?? size}({qty})
                  </span>
                ))}
            </div>
          </div>
        ))}

        {rows.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-400">
            해당 기간의 집화 실적이 없습니다.
          </div>
        )}

        <p className="text-xs text-slate-400 pt-1">* 기준일자: {formatDate(fromDate)} ~ {formatDate(toDate)} (집화완료일 기준)</p>
      </div>
    </DriverShell>
  );
}
