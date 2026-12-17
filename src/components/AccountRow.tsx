"use client";

import { useState } from "react";
import { userStatusLabel } from "@/lib/labels";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";

type Account = {
  id: string;
  name: string;
  loginId: string;
  phone: string | null;
  email: string | null;
  status: "PENDING" | "ACTIVE" | "REJECTED" | "INACTIVE";
};

export function AccountRow({
  account,
  isMe,
  updateAccountContactAction,
  changeAccountPasswordAction,
  deleteAction,
}: {
  account: Account;
  isMe: boolean;
  updateAccountContactAction: (formData: FormData) => Promise<void>;
  changeAccountPasswordAction: (formData: FormData) => Promise<void>;
  deleteAction: (formData: FormData) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <tr className="has-[:checked]:bg-brand-navy/5">
        <td className="px-4 py-2">
          <div className="flex items-center gap-2">
            <input type="radio" name="selectedAccountId" defaultChecked={isMe} className="accent-brand-navy" />
            {account.name}
            {isMe && <span className="text-xs text-slate-400">(나)</span>}
          </div>
        </td>
        <td className="px-4 py-2">{account.loginId}</td>
        <td className="px-4 py-2">{account.phone ?? "-"}</td>
        <td className="px-4 py-2">
          <span
            className={`text-xs px-2 py-0.5 rounded-full ${
              account.status === "ACTIVE"
                ? "bg-emerald-50 text-emerald-700"
                : account.status === "REJECTED"
                ? "bg-red-50 text-red-700"
                : account.status === "INACTIVE"
                ? "bg-slate-200 text-slate-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {userStatusLabel[account.status]}
          </span>
        </td>
        <td className="px-4 py-2">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setOpen(true)} className="text-xs text-brand-navy hover:underline">
              수정
            </button>
            {!isMe && (
              <form action={deleteAction}>
                <input type="hidden" name="userId" value={account.id} />
                <ConfirmSubmitButton confirmMessage={`${account.name}(${account.loginId}) 계정을 삭제하시겠습니까?`} className="text-xs text-brand-red hover:underline">
                  삭제
                </ConfirmSubmitButton>
              </form>
            )}
          </div>
        </td>
      </tr>

      {open && (
        <tr>
          <td colSpan={5} className="p-0">
            <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
              <div className="bg-white rounded-2xl overflow-hidden shadow-xl w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
                  <p className="text-sm font-medium text-slate-700">{account.name}({account.loginId}) 정보 수정</p>
                  <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600 text-lg leading-none">
                    &times;
                  </button>
                </div>
                <div className="p-5 space-y-5">
                  <form action={updateAccountContactAction} className="space-y-3">
                    <input type="hidden" name="userId" value={account.id} />
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">연락처</label>
                      <input name="phone" defaultValue={account.phone ?? ""} placeholder="010-0000-0000" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">이메일 주소</label>
                      <input name="email" type="email" defaultValue={account.email ?? ""} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    </div>
                    <button type="submit" className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg py-2 text-sm font-medium transition">
                      연락처/이메일 저장
                    </button>
                  </form>

                  <div className="border-t border-slate-100 pt-4">
                    <p className="text-xs font-medium text-slate-600 mb-2">비밀번호 변경</p>
                    <form action={changeAccountPasswordAction} className="space-y-2">
                      <input type="hidden" name="userId" value={account.id} />
                      <input name="currentPassword" type="password" required placeholder="현재 비밀번호" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                      <input name="newPassword" type="password" required placeholder="신규 비밀번호 (6자 이상)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                      <input name="confirmPassword" type="password" required placeholder="신규 비밀번호 확인" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                      <button type="submit" className="w-full bg-slate-700 hover:bg-slate-800 text-white rounded-lg py-2 text-sm font-medium transition">
                        비밀번호 변경
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
