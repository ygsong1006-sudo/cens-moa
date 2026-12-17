import { requireOperator } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { operatorNav } from "@/lib/nav";
import { ClientDetailCard } from "@/components/ClientDetailCard";
import { ErrorBanner } from "@/components/ErrorBanner";
import {
  createClientAction,
  updateClientAction,
  toggleActiveAction,
  uploadAttachmentAction,
  viewAsClientAction,
  addPickupLocationAction,
  updatePickupLocationAction,
  deletePickupLocationAction,
  setDefaultPickupLocationAction,
} from "./actions";

export default async function OperatorClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; error?: string }>;
}) {
  const session = await requireOperator();
  const { q, error } = await searchParams;

  const clients = await prisma.clientCompany.findMany({
    where: q ? { name: { contains: q } } : undefined,
    orderBy: { name: "asc" },
    include: { priceRows: true, pickupLocations: { orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] } },
  });

  return (
    <AppShell role="운영자" orgName={session.orgName} userName={session.name} navItems={operatorNav} currentPath="/operator/clients">
      <PageHeader title="기준정보 - 고객관리" breadcrumb="기준정보 > 고객관리" />
      <div className="p-8 space-y-6">
        <ErrorBanner message={error} />
        <form className="flex items-center gap-2">
          <input name="q" defaultValue={q ?? ""} placeholder="고객명 검색" className="rounded-lg border border-slate-300 px-3 py-2 text-sm w-64" />
          <button className="text-sm bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-3 py-2">검색</button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-700 mb-3">신규 고객사 등록</p>
          <form action={createClientAction} className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <input name="code" required maxLength={2} placeholder="고객코드(약어 2자, 예:CS)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase" />
            <input name="name" required placeholder="고객사명" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input name="businessNo" placeholder="사업자번호" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input name="contactName" placeholder="담당자명" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input name="contactPhone" placeholder="담당자 연락처" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <button type="submit" className="bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg py-2 text-sm font-medium transition col-span-2 md:col-span-1">
              등록
            </button>
          </form>
        </div>

        <div className="space-y-3">
          {clients.map((c) => (
            <ClientDetailCard
              key={c.id}
              client={{
                id: c.id,
                code: c.code,
                name: c.name,
                businessNo: c.businessNo,
                contactName: c.contactName,
                contactPhone: c.contactPhone,
                contactEmail: c.contactEmail,
                note: c.note,
                active: c.active,
                attachmentUrl: c.attachmentUrl,
                attachmentName: c.attachmentName,
                prices: Object.fromEntries(c.priceRows.map((p) => [p.sizeCode, p.basePrice])),
                pickupLocations: c.pickupLocations,
              }}
              updateAction={updateClientAction}
              toggleActiveAction={toggleActiveAction}
              uploadAttachmentAction={uploadAttachmentAction}
              viewAsClientAction={viewAsClientAction}
              addPickupLocationAction={addPickupLocationAction}
              updatePickupLocationAction={updatePickupLocationAction}
              deletePickupLocationAction={deletePickupLocationAction}
              setDefaultPickupLocationAction={setDefaultPickupLocationAction}
            />
          ))}
          {clients.length === 0 && <p className="text-sm text-slate-400">등록된 고객사가 없습니다.</p>}
        </div>

        <p className="text-xs text-slate-400">
          * 계정 승인/발급은 &lsquo;기준정보 &gt; 계정관리&rsquo;에서 처리합니다.
        </p>
      </div>
    </AppShell>
  );
}
