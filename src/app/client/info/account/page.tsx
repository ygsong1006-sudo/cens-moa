import { requireClient } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { clientNav } from "@/lib/nav";
import { AccountRow } from "@/components/AccountRow";
import { AddAccountModal } from "@/components/AddAccountModal";
import { AlertBanner } from "@/components/AlertBanner";
import {
  requestAddAccountAction,
  updateAccountContactAction,
  changeAccountPasswordAction,
  deleteAccountAction,
} from "./actions";

export default async function ClientAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireClient();
  const { error } = await searchParams;
  const accounts = await prisma.user.findMany({
    where: { clientId: session.clientId!, role: "CLIENT" },
    orderBy: { createdAt: "asc" },
  });

  return (
    <AppShell role="고객사" orgName={session.orgName} userName={session.name} navItems={clientNav} currentPath="/client/info/account">
      <PageHeader title="계정관리" breadcrumb="고객정보 > 계정관리" />
      <div className="p-8 space-y-6 max-w-3xl">
        <AlertBanner message={error} />

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
            <p className="text-sm font-medium text-slate-700">회사 계정 목록 ({accounts.length}/5)</p>
            <AddAccountModal requestAddAccountAction={requestAddAccountAction} />
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-4 py-2 text-left">담당자명</th>
                <th className="px-4 py-2 text-left">아이디</th>
                <th className="px-4 py-2 text-left">연락처</th>
                <th className="px-4 py-2 text-left">상태</th>
                <th className="px-4 py-2 text-left">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {accounts.map((a) => (
                <AccountRow
                  key={a.id}
                  account={a}
                  isMe={a.id === session.userId}
                  updateAccountContactAction={updateAccountContactAction}
                  changeAccountPasswordAction={changeAccountPasswordAction}
                  deleteAction={deleteAccountAction}
                />
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-400">계정 추가 신청은 최대 5개까지 가능하며, 신청 후 센터스토어 관리자 승인이 필요합니다. 초기 비밀번호는 승인 시 이메일로 발송됩니다.</p>
      </div>
    </AppShell>
  );
}
