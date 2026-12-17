import { redirect } from "next/navigation";
import { getSessionForPasswordChange } from "@/lib/auth";
import { changePasswordAction } from "./actions";

export default async function ChangePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; role?: string }>;
}) {
  const { error, role } = await searchParams;
  const found = await getSessionForPasswordChange(role);
  if (!found) redirect("/login");

  return (
    <div className="flex-1 flex items-center justify-center bg-brand-navy px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <h1 className="text-xl font-bold text-white">비밀번호 변경</h1>
          <p className="text-white/60 text-sm mt-1">최초 로그인 시 비밀번호를 변경해야 합니다.</p>
        </div>
        <form action={changePasswordAction} className="bg-white rounded-2xl shadow-xl p-6 space-y-4">
          <input type="hidden" name="slot" value={found.slot} />
          <p className="text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2">
            <span className="font-medium text-slate-700">{found.session.name}</span> 계정의 비밀번호를 변경합니다.
          </p>
          {error === "short" && <p className="text-sm text-brand-red bg-brand-red/5 rounded-xl px-3 py-2">비밀번호는 6자 이상이어야 합니다.</p>}
          {error === "mismatch" && <p className="text-sm text-brand-red bg-brand-red/5 rounded-xl px-3 py-2">비밀번호가 일치하지 않습니다.</p>}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">새 비밀번호</label>
            <input name="newPassword" type="password" required className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">새 비밀번호 확인</label>
            <input name="confirmPassword" type="password" required className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white rounded-xl py-2 text-sm font-medium transition">
            변경하고 시작하기
          </button>
        </form>
      </div>
    </div>
  );
}
