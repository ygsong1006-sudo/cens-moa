import { requireOperator } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { operatorNav } from "@/lib/nav";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { EditDriverModal } from "@/components/EditDriverModal";
import { deactivateDriverAction, activateDriverAction, updateDriverInfoAction } from "./actions";

export default async function OperatorDriversPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string; vehicleNo?: string }>;
}) {
  const session = await requireOperator();
  const { name, vehicleNo } = await searchParams;

  const drivers = await prisma.user.findMany({
    where: {
      role: "DRIVER",
      status: { in: ["ACTIVE", "REJECTED"] }, // 승인은 계정관리에서 처리 — 여기는 운영 중/비활성 기사만
      ...(name ? { name: { contains: name } } : {}),
      ...(vehicleNo ? { vehicleNo: { contains: vehicleNo } } : {}),
    },
    include: { driverAssignments: { include: { client: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <AppShell role="운영자" orgName={session.orgName} userName={session.name} navItems={operatorNav} currentPath="/operator/drivers">
      <PageHeader title="기준정보 - 수거기사관리" breadcrumb="기준정보 > 수거기사관리" />
      <div className="p-8 space-y-6">
        <form className="flex items-center gap-2">
          <input name="name" defaultValue={name ?? ""} placeholder="기사명" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input name="vehicleNo" defaultValue={vehicleNo ?? ""} placeholder="차량번호" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <button className="text-sm bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-3 py-2">조회</button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-4 py-2 text-left">기사명</th>
                <th className="px-4 py-2 text-left">전화번호</th>
                <th className="px-4 py-2 text-left">차량번호</th>
                <th className="px-4 py-2 text-left">집화대상고객</th>
                <th className="px-4 py-2 text-left">상태</th>
                <th className="px-4 py-2 text-left">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {drivers.map((d) => (
                <tr key={d.id} className={d.status === "REJECTED" ? "opacity-50" : undefined}>
                  <td className="px-4 py-2">
                    <a href={`/operator/drivers/${d.id}`} className="text-brand-navy hover:underline font-medium">
                      {d.name}
                    </a>
                  </td>
                  <td className="px-4 py-2">{d.phone ?? "-"}</td>
                  <td className="px-4 py-2 font-mono">{d.vehicleNo ?? "-"}</td>
                  <td className="px-4 py-2">
                    {d.driverAssignments.length > 0 ? (
                      d.driverAssignments.map((a) => a.client.name).join(", ")
                    ) : (
                      <span className="text-slate-400">미배정</span>
                    )}
                  </td>
                  <td className="px-4 py-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${d.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                      {d.status === "ACTIVE" ? "운영중" : "비활성"}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-2">
                      <a href={`/operator/drivers/${d.id}`} className="text-xs text-brand-navy hover:underline">
                        배정/실적
                      </a>
                      <EditDriverModal driver={d} updateDriverInfoAction={updateDriverInfoAction} />
                      {d.status === "ACTIVE" ? (
                        <form action={deactivateDriverAction}>
                          <input type="hidden" name="driverId" value={d.id} />
                          <ConfirmSubmitButton confirmMessage={`${d.name} 기사를 비활성화하시겠습니까? 배정된 고객사가 모두 해제됩니다.`} className="text-xs text-brand-red hover:underline">
                            비활성화
                          </ConfirmSubmitButton>
                        </form>
                      ) : (
                        <form action={activateDriverAction}>
                          <input type="hidden" name="driverId" value={d.id} />
                          <button type="submit" className="text-xs text-brand-navy hover:underline">
                            활성화
                          </button>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {drivers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    조건에 맞는 수거기사가 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-400">* 신규 기사 승인/계정 발급은 &lsquo;기준정보 &gt; 계정관리&rsquo;에서 처리합니다.</p>
      </div>
    </AppShell>
  );
}
