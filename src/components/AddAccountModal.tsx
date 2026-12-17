"use client";

import { useState } from "react";
import { LoginIdField } from "@/components/LoginIdField";
import { PrivacyConsentField } from "@/components/PrivacyConsentField";

export function AddAccountModal({ requestAddAccountAction }: { requestAddAccountAction: (formData: FormData) => Promise<void> }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="text-xs text-brand-navy hover:underline">
        계정 추가 신청
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl overflow-hidden shadow-xl w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <p className="text-sm font-medium text-slate-700">계정 추가 신청</p>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600 text-lg leading-none">
                &times;
              </button>
            </div>
            <form
              action={async (fd) => {
                await requestAddAccountAction(fd);
                setOpen(false);
              }}
              className="p-5 space-y-3"
            >
              <div>
                <label className="block text-xs text-slate-500 mb-1">담당자명</label>
                <input name="name" required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">희망 아이디</label>
                <LoginIdField className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">연락처</label>
                <input name="phone" placeholder="010-0000-0000" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">이메일 주소</label>
                <input name="email" type="email" required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <p className="text-[11px] text-slate-400">신청 후 센터스토어 관리자 승인이 필요하며, 초기 비밀번호는 이메일로 발송됩니다.</p>
              <PrivacyConsentField />
              <button type="submit" className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg py-2 text-sm font-medium transition">
                신청
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
