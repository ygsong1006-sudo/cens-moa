"use client";

import { useState } from "react";
import { SubmitButton } from "@/components/SubmitButton";

// 수거기사는 전화번호/차량번호를 스스로 변경할 수 없고(모든 기준값의 근거이므로) 운영자에게
// 문의하도록 안내하고 있음 — 그 문의를 실제로 처리할 수 있는 창구가 이 모달임
export function EditDriverModal({
  driver,
  updateDriverInfoAction,
}: {
  driver: { id: string; name: string; phone: string | null; vehicleNo: string | null; email: string | null };
  updateDriverInfoAction: (formData: FormData) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="text-xs text-brand-navy hover:underline">
        수정
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl overflow-hidden shadow-xl w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <p className="text-sm font-medium text-slate-700">{driver.name} 기사 정보 수정</p>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600 text-lg leading-none">
                &times;
              </button>
            </div>
            <form
              action={async (fd) => {
                await updateDriverInfoAction(fd);
                setOpen(false);
              }}
              className="p-5 space-y-3"
            >
              <input type="hidden" name="driverId" value={driver.id} />
              <div>
                <label className="block text-xs text-slate-500 mb-1">전화번호</label>
                <input name="phone" defaultValue={driver.phone ?? ""} placeholder="010-0000-0000" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">차량번호</label>
                <input name="vehicleNo" defaultValue={driver.vehicleNo ?? ""} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">이메일 주소</label>
                <input name="email" type="email" defaultValue={driver.email ?? ""} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <p className="text-[11px] text-slate-400">전화번호·차량번호는 모든 기준값의 근거가 되므로 기사 본인은 변경할 수 없고, 운영자만 이 화면에서 수정할 수 있습니다.</p>
              <SubmitButton pendingText="저장 중..." className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg py-2 text-sm font-medium">
                저장
              </SubmitButton>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
