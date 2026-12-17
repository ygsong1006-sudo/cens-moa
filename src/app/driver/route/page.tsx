import { requireDriver } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { DriverShell } from "@/components/DriverShell";
import { ensurePickupLocationCoords } from "@/lib/geocode";
import { PickupRouteMap } from "@/components/PickupRouteMap";
import type { PickupLocation } from "@prisma/client";

// 집화예정시간에 여러 시간대가 함께 적혀 있을 수 있어(예: "오전 10:00 / 오후 15:00 2회 집화")
// 모든 HH:MM을 찾아 그중 가장 이른 시간을 기준으로 경로를 정렬한다.
function extractSortMinutes(note: string | null): number {
  if (!note) return 99999;
  const matches = [...note.matchAll(/(\d{1,2}):(\d{2})/g)];
  if (matches.length === 0) return 99999;
  return Math.min(...matches.map((m) => parseInt(m[1], 10) * 60 + parseInt(m[2], 10)));
}

export default async function DriverRoutePage() {
  const session = await requireDriver();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const orders = await prisma.order.findMany({
    where: {
      progress: "COLLECTING",
      orderDate: { gte: today, lt: tomorrow },
      ...(session.role === "SUPER_ADMIN"
        ? {}
        : { client: { OR: [{ driverAssignments: { some: { driverId: session.userId } } }, { driverAssignments: { none: {} } }] } }),
    },
    include: {
      client: { include: { pickupLocations: { where: { isDefault: true }, take: 1 } } },
      sender: { include: { pickupLocation: true } },
    },
  });

  // 집화지 단위로 경로를 구성함 — 한 고객사가 여러 집화지를 쓰면 각각 별도 경유지로 표시됨
  const locationMap = new Map<string, { location: PickupLocation; clientName: string }>();
  for (const o of orders) {
    const location = o.sender?.pickupLocation ?? o.client.pickupLocations[0] ?? null;
    if (location) locationMap.set(location.id, { location, clientName: o.client.name });
  }

  const stops: { id: string; name: string; address: string; timeNote: string | null; lat: number; lng: number }[] = [];
  for (const { location, clientName } of locationMap.values()) {
    const coords = await ensurePickupLocationCoords(location);
    if (coords) {
      stops.push({ id: location.id, name: `${clientName}-${location.name}`, address: location.address, timeNote: location.timeNote, lat: coords.lat, lng: coords.lng });
    }
  }
  stops.sort((a, b) => extractSortMinutes(a.timeNote) - extractSortMinutes(b.timeNote));

  return (
    <DriverShell userName={session.name} currentPath="/driver/route">
      <div className="p-4 space-y-3">
        <p className="text-sm font-bold text-brand-navy">오늘의 집화경로</p>

        {stops.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-400">
            오늘 집화할 경로가 없습니다.
          </div>
        ) : (
          <>
            <PickupRouteMap stops={stops} />
            <ol className="space-y-2">
              {stops.map((s, i) => (
                <li key={s.id} className="bg-white rounded-2xl border border-slate-200 p-3 flex items-start gap-3">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-brand-navy text-white text-xs flex items-center justify-center font-bold">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-slate-800">{s.name}</p>
                    <p className="text-xs text-slate-500">{s.address}</p>
                    <p className="text-xs text-slate-400">집화예정: {s.timeNote ?? "-"}</p>
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
        <p className="text-xs text-slate-400 pt-2">
          * 지도/좌표는 카카오맵으로 제공됩니다.
        </p>
      </div>
    </DriverShell>
  );
}
