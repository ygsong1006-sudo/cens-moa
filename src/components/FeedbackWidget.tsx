"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { submitFeedbackAction } from "@/lib/feedback";
import { SubmitButton } from "@/components/SubmitButton";

// 어느 화면에서든 떠 있는 작은 피드백 버튼 — 외부 테스터가 수정/개선 요청을 그 자리에서 남기면
// 운영자 콘솔의 "피드백함"에 모여, 다음 Claude Code 작업 지시로 정리해 넘길 수 있음
export function FeedbackWidget({ reporterRole, reporterName }: { reporterRole: "CLIENT" | "OPERATOR" | "DRIVER"; reporterName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setSent(false);
        }}
        className="fixed bottom-5 right-5 z-40 bg-brand-navy hover:bg-brand-navy-dark text-white text-xs font-semibold rounded-full px-4 py-2.5 shadow-lg"
      >
        피드백 남기기
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl overflow-hidden shadow-xl w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <p className="text-sm font-medium text-slate-700">피드백 남기기</p>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600 text-lg leading-none">
                &times;
              </button>
            </div>
            {sent ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-sm text-slate-600">전달됐습니다. 확인해서 반영하겠습니다.</p>
                <button type="button" onClick={() => setOpen(false)} className="text-sm text-brand-navy hover:underline">
                  닫기
                </button>
              </div>
            ) : (
              <form
                action={async (fd) => {
                  await submitFeedbackAction(fd);
                  setSent(true);
                }}
                className="p-5 space-y-3"
              >
                <input type="hidden" name="reporterRole" value={reporterRole} />
                <input type="hidden" name="reporterName" value={reporterName} />
                <input type="hidden" name="pageUrl" value={pathname} />
                <div>
                  <label className="block text-xs text-slate-500 mb-1">지금 이 화면({pathname})에 대해 어떤 점을 고치거나 바꾸고 싶으신가요?</label>
                  <textarea name="message" required rows={4} placeholder="예: 이 버튼을 누르면 안내 문구가 잘려서 다 안 보여요" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <SubmitButton pendingText="전달 중..." className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg py-2 text-sm font-medium">
                  전달하기
                </SubmitButton>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
