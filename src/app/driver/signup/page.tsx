import Image from "next/image";
import { AddressSearchField } from "@/components/AddressSearchField";
import { DriverOtpField } from "@/components/DriverOtpField";
import { LoginIdField } from "@/components/LoginIdField";
import { PrivacyConsentField } from "@/components/PrivacyConsentField";
import { driverSignupAction } from "./actions";

export default async function DriverSignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const { error, success } = await searchParams;

  return (
    <div className="flex-1 flex items-center justify-center bg-brand-navy px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-white">
            CENS-택배모아
          </h1>
          <p className="text-white/60 text-sm mt-1">수거기사 신규계정신청</p>
        </div>

        {success ? (
          <div className="bg-white rounded-2xl shadow-xl p-6 text-center space-y-3">
            <div className="flex justify-center pb-1">
              <Image src="/centerstore-logo.png" alt="CENTER STORE" width={140} height={23} />
            </div>
            <p className="text-sm text-slate-700">
              계정 신청이 접수되었습니다. 센터스토어 관리자 승인 후 초기 비밀번호를 안내드립니다.
            </p>
            <a href="/driver/login" className="inline-block text-sm text-brand-navy hover:underline">
              로그인 화면으로
            </a>
          </div>
        ) : (
          // DriverOtpField는 자체 <form>을 가지고 있어 가입 폼 안에 직접 넣으면 <form> 중첩(잘못된 HTML)이 됨.
          // 그래서 가입 폼(display:contents)과 DriverOtpField를 같은 flex 컨테이너의 형제로 두고
          // order 유틸리티로 시각적 순서만 원래대로 맞춤 — 실제 제출은 hidden input의 form="driver-signup-form" 속성으로 연결됨.
          <div className="bg-white rounded-2xl shadow-xl p-6 flex flex-col gap-4">
            <form id="driver-signup-form" action={driverSignupAction} className="contents">
              <div className="order-1 flex justify-center pb-1">
                <Image src="/centerstore-logo.png" alt="CENTER STORE" width={140} height={23} />
              </div>
              {error === "duplicate" && (
                <p className="order-2 text-sm text-brand-red bg-brand-red/5 rounded-xl px-3 py-2">이미 사용 중인 아이디입니다.</p>
              )}
              {error === "invalid" && (
                <p className="order-2 text-sm text-brand-red bg-brand-red/5 rounded-xl px-3 py-2">모든 필수 항목을 입력해 주세요.</p>
              )}
              {error === "phone" && (
                <p className="order-2 text-sm text-brand-red bg-brand-red/5 rounded-xl px-3 py-2">휴대폰 인증을 완료해 주세요.</p>
              )}
              {error === "privacy" && (
                <p className="order-2 text-sm text-brand-red bg-brand-red/5 rounded-xl px-3 py-2">개인정보 수집·이용에 동의해 주세요.</p>
              )}
              <div className="order-3">
                <label className="block text-sm font-medium text-slate-700 mb-1">성명</label>
                <input name="name" required className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="order-4">
                <label className="block text-sm font-medium text-slate-700 mb-1">희망 아이디</label>
                <LoginIdField className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="order-6">
                <label className="block text-sm font-medium text-slate-700 mb-1">이메일 주소</label>
                <input name="email" type="email" required placeholder="example@company.com" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="order-7">
                <label className="block text-sm font-medium text-slate-700 mb-1">차량번호</label>
                <input name="vehicleNo" required placeholder="12가3456" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="order-8 grid grid-cols-1 gap-2">
                <AddressSearchField addressName="address" zipcodeName="zipcode" required />
              </div>
              <div className="order-9">
                <PrivacyConsentField />
              </div>
              <button type="submit" className="order-10 w-full bg-brand-navy hover:bg-brand-navy-dark text-white rounded-xl py-2 text-sm font-medium transition">
                신청
              </button>
              <p className="order-11 text-xs text-slate-400 text-center pt-1">비밀번호는 승인 후 센터스토어 관리자가 발급해 드립니다.</p>
              <p className="order-12 text-xs text-center">
                <a href="/driver/login" className="text-brand-navy hover:underline">로그인으로 돌아가기</a>
              </p>
            </form>
            <div className="order-5">
              <DriverOtpField outerFormId="driver-signup-form" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
