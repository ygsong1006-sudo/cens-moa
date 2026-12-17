import { requireDriver } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { DriverShell } from "@/components/DriverShell";
import { ErrorBanner } from "@/components/ErrorBanner";
import { changeMyPasswordDriverAction } from "./actions";

export default async function DriverSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const session = await requireDriver();
  const { error, success } = await searchParams;
  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.userId } });

  return (
    <DriverShell userName={session.name} currentPath="/driver/settings">
      <div className="p-4 space-y-3">
        <p className="text-sm font-bold text-brand-navy">내정보</p>

        <ErrorBanner message={error} />
        {success === "1" && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-xl px-4 py-3">
            비밀번호가 변경되었습니다.
          </div>
        )}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <p className="text-sm font-medium text-slate-700 mb-1">기본정보</p>
          <div className="text-sm text-slate-600 space-y-1">
            <p>성명: {user.name}</p>
            <p>아이디: {user.loginId}</p>
            <p>전화번호: {user.phone ?? "-"}</p>
            <p>
              차량번호: <span className="font-mono">{user.vehicleNo ?? "-"}</span>
            </p>
          </div>
          <p className="text-xs text-slate-400 pt-1">
            * 전화번호/차량번호는 배정·정산 등의 기준값이라 사전 승인이 필요합니다. 변경은 센터스토어 관리자에게 문의하세요.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <p className="text-sm font-medium text-slate-700">비밀번호 변경</p>
          <form action={changeMyPasswordDriverAction} className="space-y-2">
            <input name="currentPassword" type="password" required placeholder="현재 비밀번호" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input name="newPassword" type="password" required placeholder="새 비밀번호 (6자 이상)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <button type="submit" className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white rounded-xl py-2 text-sm font-medium transition">
              변경
            </button>
          </form>
        </div>
      </div>
    </DriverShell>
  );
}
