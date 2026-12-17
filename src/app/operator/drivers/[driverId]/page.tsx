import { notFound } from "next/navigation";
import { requireOperator } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { operatorNav } from "@/lib/nav";
import { sizeLabel, formatDate } from "@/lib/labels";
import { assignClientAction, unassignClientAction } from "../actions";

function currentMonthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default async function OperatorDriverDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ driverId: string }>;
  searchParams: Promise<{ month?: string; clientId?: string }>;
}) {
  const session = await requireOperator();
  const { driverId } = await params;
  const { month, clientId } = await searchParams;
  const targetMonth = month ?? currentMonthStr();

  const driver = await prisma.user.findUnique({
    where: { id: driverId, role: "DRIVER" },
    include: { driverAssignments: { include: { client: true } } },
  });
  if (!driver) notFound();

  const allClients = await prisma.clientCompany.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  const assignedClientIds = new Set(driver.driverAssignments.map((a) => a.clientId));
  const selectableClients = allClients.filter((c) => !assignedClientIds.has(c.id));

  const fromDate = new Date(`${targetMonth}-01T00:00:00`);
  const toDate = new Date(fromDate);
  toDate.setMonth(toDate.getMonth() + 1);
  toDate.setDate(0);
  toDate.setHours(23, 59, 59, 999);

  const collected = await prisma.order.findMany({
    where: {
      collectedByDriverId: driverId,
      collectedAt: { gte: fromDate, lte: toDate },
      ...(clientId ? { clientId } : {}),
    },
    include: { client: true },
  });

  const byDay = new Map<string, { day: string; clientName: string; count: number }>();
  for (const o of collected) {
    const day = formatDate(o.collectedAt);
    const key = `${o.clientId}__${day}`;
    if (!byDay.has(key)) byDay.set(key, { day, clientName: o.client.name, count: 0 });
    byDay.get(key)!.count += o.quantity;
  }
  const perfRows = [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
  const monthTotal = collected.reduce((sum, o) => sum + o.quantity, 0);

  return (
    <AppShell role="운영자" orgName={session.orgName} userName={session.name} navItems={operatorNav} currentPath="/operator/drivers">
      <PageHeader title={`수거기사 상세 - ${driver.name}`} breadcrumb="기준정보 > 수거기사관리 > 상세" />
      <div className="p-8 space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 text-sm text-slate-600 grid grid-cols-2 md:grid-cols-4 gap-2">
          <p>기사명: {driver.name}</p>
          <p>전화번호: {driver.phone ?? "-"}</p>
          <p>
            차량번호: <span className="font-mono">{driver.vehicleNo ?? "-"}</span>
          </p>
          <p>이메일: {driver.email ?? "-"}</p>
          <p>주소: {driver.address ?? "-"}</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-700 mb-3">집화대상고객 배정</p>
          <div className="flex flex-wrap gap-2 mb-3">
            {driver.driverAssignments.length === 0 && <span className="text-sm text-slate-400">배정된 고객사가 없습니다.</span>}
            {driver.driverAssignments.map((a) => (
              <span key={a.clientId} className="inline-flex items-center gap-1.5 text-xs bg-slate-100 rounded-full pl-3 pr-1.5 py-1">
                {a.client.name}
                <form action={unassignClientAction}>
                  <input type="hidden" name="driverId" value={driverId} />
                  <input type="hidden" name="clientId" value={a.clientId} />
                  <button type="submit" className="text-slate-400 hover:text-brand-red">
                    &times;
                  </button>
                </form>
              </span>
            ))}
          </div>
          <form action={assignClientAction} className="flex items-center gap-2">
            <input type="hidden" name="driverId" value={driverId} />
            <select name="clientId" required className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="">고객사 선택</option>
              {selectableClients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button type="submit" className="text-sm bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-3 py-2">
              추가
            </button>
          </form>
          <p className="text-xs text-slate-400 mt-2">* 한 고객사에 여러 기사를 배정할 수 있습니다(백업/분산 배정). 어떤 기사에게도 배정되지 않은 고객사는 모든 기사에게 노출됩니다.</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-700 mb-3">집화실적 조회</p>
          <form className="flex items-end gap-3 mb-3 flex-wrap">
            <input type="hidden" name="driverId" value={driverId} />
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">월</label>
              <input type="month" name="month" defaultValue={targetMonth} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">고객사</label>
              <select name="clientId" defaultValue={clientId ?? ""} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="">전체</option>
                {allClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <button className="text-sm bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-4 py-2">조회</button>
          </form>
          <p className="text-xs text-slate-400 mb-2">{targetMonth} 총 집화 {monthTotal}건</p>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-3 py-2 text-left">일자</th>
                <th className="px-3 py-2 text-left">고객사</th>
                <th className="px-3 py-2 text-right">집화건수</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {perfRows.map((r, i) => (
                <tr key={i}>
                  <td className="px-3 py-2">{r.day}</td>
                  <td className="px-3 py-2">{r.clientName}</td>
                  <td className="px-3 py-2 text-right">{r.count}</td>
                </tr>
              ))}
              {perfRows.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-slate-400">
                    해당 기간 집화 실적이 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
