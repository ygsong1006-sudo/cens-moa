import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { SignupRoleFields } from "@/components/SignupRoleFields";
import { LoginIdField } from "@/components/LoginIdField";
import { PrivacyConsentField } from "@/components/PrivacyConsentField";
import { signupAction } from "./actions";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const { error, success } = await searchParams;

  // 로그인된 고객사 계정에서 "계정 추가 신청"으로 들어온 경우, 소속 회사 정보를 자동으로 채워줌
  const clientSession = await getSession("CLIENT");
  const myClient =
    clientSession?.role === "CLIENT" && clientSession.clientId
      ? await prisma.clientCompany.findUnique({ where: { id: clientSession.clientId } })
      : null;

  return (
    <div className="flex-1 flex items-center justify-center bg-brand-navy px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-white">
            CENS-택배모아
          </h1>
          <p className="text-white/60 text-sm mt-1">신규 계정 신청</p>
        </div>

        {success ? (
          <div className="bg-white rounded-2xl shadow-xl p-6 text-center space-y-3">
            <div className="flex justify-center pb-1">
              <Image src="/centerstore-logo.png" alt="CENTER STORE" width={140} height={23} />
            </div>
            <p className="text-sm text-slate-700">
              계정 신청이 접수되었습니다. 센터스토어 관리자 승인 후 초기 비밀번호를 안내드립니다.
            </p>
            <a href="/login" className="inline-block text-sm text-brand-navy hover:underline">
              로그인 화면으로
            </a>
          </div>
        ) : (
          <form action={signupAction} encType="multipart/form-data" className="bg-white rounded-2xl shadow-xl p-6 space-y-4">
            <div className="flex justify-center pb-1">
              <Image src="/centerstore-logo.png" alt="CENTER STORE" width={140} height={23} />
            </div>
            {error === "duplicate" && (
              <p className="text-sm text-brand-red bg-brand-red/5 rounded-xl px-3 py-2">이미 사용 중인 아이디입니다.</p>
            )}
            {error && error !== "duplicate" && (
              <p className="text-sm text-brand-red bg-brand-red/5 rounded-xl px-3 py-2">{decodeURIComponent(error)}</p>
            )}

            <SignupRoleFields
              defaultCompanyName={myClient?.name}
              defaultBusinessNo={myClient?.businessNo ?? undefined}
              defaultPickupAddress={myClient?.pickupAddress ?? undefined}
              defaultPickupZipcode={myClient?.pickupZipcode ?? undefined}
            />

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">담당자명</label>
              <input name="name" required className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">희망 아이디</label>
              <LoginIdField className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">연락처</label>
              <input name="phone" placeholder="010-0000-0000" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">이메일 주소</label>
              <input name="email" type="email" required placeholder="example@company.com" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <PrivacyConsentField />
            <button type="submit" className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white rounded-xl py-2 text-sm font-medium transition">
              신청
            </button>
            <p className="text-xs text-slate-400 text-center pt-1">
              초기 비밀번호는 승인 후 이메일로 발송됩니다.
            </p>
            <p className="text-xs text-center">
              <a href="/login" className="text-brand-navy hover:underline">로그인으로 돌아가기</a>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
