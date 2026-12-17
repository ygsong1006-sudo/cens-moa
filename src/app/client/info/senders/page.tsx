import { requireClient } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { clientNav } from "@/lib/nav";
import { addSenderAction, updateSenderAction, deleteSenderAction } from "./actions";
import { AddressSearchField } from "@/components/AddressSearchField";
import { SenderRow } from "@/components/SenderRow";
import { ErrorBanner } from "@/components/ErrorBanner";

export default async function ClientSendersPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireClient();
  const { error } = await searchParams;
  const [senders, locations] = await Promise.all([
    prisma.sender.findMany({ where: { clientId: session.clientId! }, orderBy: { isDefault: "desc" } }),
    prisma.pickupLocation.findMany({ where: { clientId: session.clientId! }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] }),
  ]);
  const defaultLocationId = locations.find((l) => l.isDefault)?.id ?? locations[0]?.id ?? "";

  return (
    <AppShell role="고객사" orgName={session.orgName} userName={session.name} navItems={clientNav} currentPath="/client/info/senders">
      <PageHeader title="발송인 관리" breadcrumb="고객정보 > 발송인 관리" />
      <div className="p-8 space-y-4">
        <ErrorBanner message={error} />
        <p className="text-xs text-slate-500">
          기본적으로 로그인 고객사가 발송인으로 등록되며, 최대 50개까지 추가 등록할 수 있습니다 (추가요금 발생).
        </p>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-700 mb-3">발송인 추가</p>
          <form action={addSenderAction} className="grid grid-cols-4 gap-3 items-start">
            <div>
              <label className="block text-xs text-slate-500 mb-1">발송인명</label>
              <input name="name" required placeholder="성명 or 기업명" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <AddressSearchField required searchOnly addressWrapperClassName="col-span-2" />
            <div>
              <label className="block text-xs text-slate-500 mb-1">전화번호</label>
              <input name="phone" required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">집화지선택</label>
              <select name="pickupLocationId" defaultValue={defaultLocationId} required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                    {l.isDefault ? " (기본)" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-slate-500 mb-1">기본출력방식</label>
              <div className="flex items-center gap-4 pt-1.5">
                <label className="flex items-center gap-1.5 text-sm">
                  <input type="radio" name="defaultPrintType" value="ENTRUST" defaultChecked className="accent-brand-navy" /> 위탁출력
                </label>
                <label className="flex items-center gap-1.5 text-sm">
                  <input type="radio" name="defaultPrintType" value="DIRECT" className="accent-brand-navy" /> 직접출력
                </label>
              </div>
            </div>
            <button type="submit" className="bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg py-2 text-sm font-medium transition self-end">
              추가
            </button>
          </form>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100">
            <p className="text-sm font-medium text-slate-700">등록된 발송인 ({senders.length}/50)</p>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-4 py-2 text-left">발송인명</th>
                <th className="px-4 py-2 text-left">주소</th>
                <th className="px-4 py-2 text-left">우편번호</th>
                <th className="px-4 py-2 text-left">전화번호</th>
                <th className="px-4 py-2 text-left">집화지</th>
                <th className="px-4 py-2 text-left">기본출력방식</th>
                <th className="px-4 py-2 text-left">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {senders.map((s) => (
                <SenderRow key={s.id} sender={s} locations={locations} updateAction={updateSenderAction} deleteAction={deleteSenderAction} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
