import { requireDriver } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { DriverShell } from "@/components/DriverShell";
import { sizeLabel, formatDate } from "@/lib/labels";
import type { Order, PickupLocation } from "@prisma/client";

function todayStr() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default async function DriverMainPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; date?: string }>;
}) {
  const session = await requireDriver();
  const { notice, date } = await searchParams;

  const targetDateStr = date ?? todayStr();
  const targetDate = new Date(targetDateStr + "T00:00:00");
  const nextDate = new Date(targetDate);
  nextDate.setDate(nextDate.getDate() + 1);

  // 집화지시(COLLECTING)뿐 아니라 오늘 이미 집화완료(COLLECTED)한 것도 함께 보여줌 — 완료되면 목록에서
  // 바로 사라지면 "내가 그 거래처를 오늘 다녀왔는지" 헷갈릴 수 있어서, 상태 배지로 구분해 계속 보여줌
  const orders = await prisma.order.findMany({
    where: {
      progress: { in: ["COLLECTING", "COLLECTED"] },
      orderDate: { gte: targetDate, lt: nextDate },
      ...(session.role === "SUPER_ADMIN"
        ? {}
        : { client: { OR: [{ driverAssignments: { some: { driverId: session.userId } } }, { driverAssignments: { none: {} } }] } }),
    },
    include: {
      client: { include: { pickupLocations: { where: { isDefault: true }, take: 1 } } },
      sender: { include: { pickupLocation: true } },
    },
    orderBy: { client: { name: "asc" } },
  });

  const groups = new Map<string, { client: { id: string; name: string }; location: PickupLocation | null; orders: Order[] }>();
  for (const o of orders) {
    const location = o.sender?.pickupLocation ?? o.client.pickupLocations[0] ?? null;
    const key = location?.id ?? `client-${o.clientId}`;
    if (!groups.has(key)) groups.set(key, { client: o.client, location, orders: [] });
    groups.get(key)!.orders.push(o);
  }

  return (
    <DriverShell userName={session.name} currentPath="/driver">
      <div className="p-4 space-y-3">
        {notice === "alreadydone" && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl px-3 py-2">
            해당 물량은 다른 기사님이 먼저 처리해서, 방금 하신 처리는 반영되지 않았습니다.
          </div>
        )}

        <form className="bg-white rounded-2xl border border-slate-200 p-3 flex items-end gap-2">
          <div className="flex-1">
            <label className="block text-xs text-slate-500 mb-1">조회일자</label>
            <input type="date" name="date" defaultValue={targetDateStr} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
          </div>
          <button className="text-sm bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-4 py-1.5">조회</button>
        </form>

        <p className="text-sm font-bold text-brand-navy">{formatDate(targetDate)} 집화 목록</p>

        {[...groups.values()].map(({ client, location, orders }) => {
          const collecting = orders.filter((o) => o.progress === "COLLECTING");
          const collected = orders.filter((o) => o.progress === "COLLECTED");
          const sizeCounts = new Map<string, number>();
          for (const o of orders) {
            sizeCounts.set(o.requestedSize, (sizeCounts.get(o.requestedSize) ?? 0) + o.quantity);
          }
          return (
            <div key={location?.id ?? client.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-bold text-slate-800">
                  {client.name}
                  {location && <span className="text-slate-400 font-normal">-{location.name}</span>}
                </p>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    collecting.length > 0 ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {collecting.length > 0 ? `집화지시 ${collecting.length}건` : `집화완료 ${collected.length}건`}
                </span>
              </div>
              <p className="text-xs text-slate-500">{location?.address ?? "집화주소 미등록"}</p>
              <p className="text-xs text-slate-500">집화예정시간: {location?.timeNote ?? "-"}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[...sizeCounts.entries()].map(([size, qty]) => (
                  <span key={size} className="text-xs bg-slate-100 rounded-full px-2 py-0.5 text-slate-600">
                    {sizeLabel[size]}({qty})
                  </span>
                ))}
              </div>
              {collecting.length > 0 ? (
                <a
                  href={`/driver/pickup/${location?.id ?? client.id}`}
                  className="block text-center bg-brand-navy hover:bg-brand-navy-dark text-white rounded-xl py-2.5 text-sm font-medium mt-1"
                >
                  집화처리
                </a>
              ) : (
                <p className="text-center text-xs text-emerald-600 py-1">집화완료 처리된 거래처입니다.</p>
              )}
            </div>
          );
        })}

        {groups.size === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-400">
            해당 일자에 집화할 물량이 없습니다.
          </div>
        )}
      </div>
    </DriverShell>
  );
}
