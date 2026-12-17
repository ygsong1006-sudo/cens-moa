"use client";

import { useActionState, useState } from "react";
import { requestOtpAction, type OtpRequestState } from "@/app/driver/signup/actions";

const initialOtpState: OtpRequestState = { token: "", code: "" };

export function DriverOtpField({ outerFormId }: { outerFormId: string }) {
  const [phone, setPhone] = useState("");
  const [state, formAction] = useActionState(requestOtpAction, initialOtpState);
  const [inputCode, setInputCode] = useState("");
  const [verified, setVerified] = useState(false);

  function confirmCode() {
    if (state.code && inputCode === state.code) setVerified(true);
  }

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700 mb-1">전화번호</label>

      {/* 가입 폼(outerFormId)과는 별도인 독립 폼 — 중첩(<form> 안에 <form>)이 아니라 형제 폼이라
          인증번호 요청 시 이 폼만 제출되고, 가입 폼의 성명/아이디 등 다른 입력값은 영향받지 않음 */}
      <form action={formAction} className="flex gap-2">
        <input
          name="phone"
          required
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            setVerified(false);
          }}
          placeholder="010-0000-0000"
          readOnly={verified}
          className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm read-only:bg-slate-50"
        />
        <button
          type="submit"
          disabled={!phone || verified}
          className="text-xs whitespace-nowrap bg-slate-700 hover:bg-slate-800 disabled:opacity-40 text-white rounded-xl px-3"
        >
          인증번호 발송
        </button>
      </form>

      {state.code && !verified && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-xs text-amber-800">
          (테스트 환경 — 실제 SMS 미연동) 발송된 인증번호: <span className="font-mono font-bold">{state.code}</span>
        </div>
      )}

      {!verified ? (
        <div className="flex gap-2">
          <input
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value)}
            placeholder="인증번호 6자리"
            maxLength={6}
            disabled={!state.code}
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
          />
          <button
            type="button"
            onClick={confirmCode}
            disabled={!state.code || inputCode.length < 6}
            className="text-xs whitespace-nowrap bg-brand-navy hover:bg-brand-navy-dark disabled:opacity-40 text-white rounded-xl px-3"
          >
            확인
          </button>
        </div>
      ) : (
        <p className="text-xs text-emerald-700">✓ 휴대폰 인증 완료</p>
      )}

      {/* 가입 폼에는 이 hidden 입력들만 form="" 속성으로 연결 — 서버가 최종 제출 시 재검증함 */}
      <input type="hidden" form={outerFormId} name="phone" value={phone} />
      <input type="hidden" form={outerFormId} name="otpToken" value={state.token} />
      <input type="hidden" form={outerFormId} name="otpCode" value={inputCode} />
    </div>
  );
}
