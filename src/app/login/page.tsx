import Image from "next/image";
import { loginAction } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="flex-1 flex items-center justify-center bg-brand-navy px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="text-white/60 text-sm mb-1">
            택배를 하나로 모아서 경제성을 확보하는 플랫폼
          </p>
          <h1 className="text-2xl font-bold text-white">
            CENS-택배모아
          </h1>
        </div>

        <form
          action={loginAction}
          className="bg-white rounded-2xl shadow-xl p-6 space-y-4"
        >
          <div className="flex justify-center pb-1">
            <Image src="/centerstore-logo.png" alt="CENTER STORE" width={150} height={25} priority />
          </div>
          {error === "pending" && (
            <p className="text-sm text-amber-700 bg-amber-50 rounded-xl px-3 py-2">
              계정 승인 대기 중입니다. 센터스토어 관리자 승인 후 이용 가능합니다.
            </p>
          )}
          {error === "rejected" && (
            <p className="text-sm text-brand-red bg-brand-red/5 rounded-xl px-3 py-2">
              계정 신청이 승인 거부되었습니다. 센터스토어에 문의해 주세요.
            </p>
          )}
          {error === "wrongapp" && (
            <p className="text-sm text-brand-red bg-brand-red/5 rounded-xl px-3 py-2">
              수거기사 계정은 이 화면에서 로그인할 수 없습니다.
            </p>
          )}
          {error === "locked" && (
            <p className="text-sm text-brand-red bg-brand-red/5 rounded-xl px-3 py-2">
              비밀번호를 5회 이상 잘못 입력하여 계정이 일시적으로 잠겼습니다. 15분 후 다시 시도해 주세요.
            </p>
          )}
          {error && error !== "pending" && error !== "rejected" && error !== "wrongapp" && error !== "locked" && (
            <p className="text-sm text-brand-red bg-brand-red/5 rounded-xl px-3 py-2">
              아이디 또는 비밀번호가 올바르지 않습니다.
            </p>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              아이디
            </label>
            <input
              name="loginId"
              required
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              비밀번호
            </label>
            <input
              name="password"
              type="password"
              required
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white rounded-xl py-2 text-sm font-medium transition"
          >
            로그인
          </button>
          <p className="text-xs text-center pt-1">
            <a href="/signup" className="text-brand-navy hover:underline">
              신규 계정 신청
            </a>
          </p>
        </form>
      </div>
    </div>
  );
}
