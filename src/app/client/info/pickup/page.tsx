import { requireClient } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { clientNav } from "@/lib/nav";
import { ErrorBanner } from "@/components/ErrorBanner";
import { AddressSearchField } from "@/components/AddressSearchField";
import { FileUploadButton } from "@/components/FileUploadButton";
import { PickupLocationRow } from "@/components/PickupLocationRow";
import { PickupTimeField } from "@/components/PickupTimeField";
import {
  uploadClientAttachmentAction,
  addPickupLocationAction,
  updatePickupLocationAction,
  deletePickupLocationAction,
  setDefaultPickupLocationAction,
} from "./actions";

export default async function ClientPickupInfoPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireClient();
  const { error } = await searchParams;
  const client = await prisma.clientCompany.findUniqueOrThrow({ where: { id: session.clientId! } });
  const locations = await prisma.pickupLocation.findMany({
    where: { clientId: session.clientId! },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });

  return (
    <AppShell role="고객사" orgName={session.orgName} userName={session.name} navItems={clientNav} currentPath="/client/info/pickup">
      <PageHeader title="집화지 정보" breadcrumb="고객정보 > 집화지 정보" />
      <div className="p-8 space-y-4 max-w-3xl">
        <ErrorBanner message={error} />
        <p className="text-xs text-slate-500">
          집화지는 여러 곳을 등록할 수 있습니다. 발송인 등록 시 어느 집화지에서 나가는 물량인지 선택하게 됩니다.
        </p>

        <div className="space-y-2">
          {locations.map((loc) => (
            <PickupLocationRow
              key={loc.id}
              location={loc}
              companyName={client.name}
              updateAction={updatePickupLocationAction}
              deleteAction={deletePickupLocationAction}
              setDefaultAction={setDefaultPickupLocationAction}
            />
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-700 mb-3">집화지 추가</p>
          <form action={addPickupLocationAction} className="grid grid-cols-2 md:grid-cols-4 gap-3 items-start">
            <div>
              <label className="block text-xs text-slate-500 mb-1">집화지명</label>
              <input name="name" placeholder={`집화지${locations.length + 1}`} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <AddressSearchField required searchOnly addressWrapperClassName="col-span-2" />
            <div>
              <label className="block text-xs text-slate-500 mb-1">전화번호</label>
              <input name="phone" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">담당자</label>
              <input name="manager" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div className="col-span-2 md:col-span-3">
              <label className="block text-xs text-slate-500 mb-1">집화예정시간 (24시간 기준, 1차/2차 집화가 있으면 추가)</label>
              <PickupTimeField />
            </div>
            <button type="submit" className="bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg py-2 text-sm font-medium transition col-span-2 md:col-span-4">
              추가
            </button>
          </form>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-700 mb-2">첨부서류 (사업자등록증 등)</p>
          <div className="flex items-center gap-2 text-sm mb-2">
            <span className="text-slate-500">현재 파일:</span>
            {client.attachmentUrl ? (
              <a href={client.attachmentUrl} target="_blank" rel="noreferrer" className="text-brand-navy hover:underline">
                {client.attachmentName ?? "첨부파일"}
              </a>
            ) : (
              <span className="text-slate-400">등록된 파일 없음</span>
            )}
          </div>
          <form action={uploadClientAttachmentAction} className="flex items-center gap-2">
            <FileUploadButton name="file" accept=".pdf,.jpg,.jpeg,.png,.gif,.doc,.docx" required buttonLabel="사업자등록증 등록" />
            <button type="submit" className="text-sm bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-3 py-1.5">
              업로드
            </button>
          </form>
          <p className="text-xs text-slate-400 mt-2">여기서 등록/수정한 파일은 센터스토어 관리자 화면(고객관리)에도 동일하게 반영됩니다.</p>
        </div>
      </div>
    </AppShell>
  );
}
