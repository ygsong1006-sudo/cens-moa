"use client";

import { useState } from "react";

type SenderOption = { id: string; name: string; isDefault: boolean; defaultPrintType: string | null };

// 발송인 선택과 출력형태를 한 컴포넌트에서 같이 관리 — 발송인을 바꾸면 그 발송인의 "기본출력방식"이
// 출력형태 드롭다운에 자동 반영되지만, 사용자가 드롭다운에서 직접 바꾸는 것도 계속 가능함(강제 아님).
export function SenderSelectField({ senders }: { senders: SenderOption[] }) {
  const defaultSender = senders.find((s) => s.isDefault) ?? senders[0];
  const [manual, setManual] = useState(false);
  const [printType, setPrintType] = useState(defaultSender?.defaultPrintType ?? "ENTRUST");

  return (
    <>
      <div>
        <label className="block text-xs text-slate-500 mb-1">보내는분</label>
        <select
          name="senderId"
          defaultValue={defaultSender?.id ?? ""}
          onChange={(e) => {
            setManual(e.target.value === "");
            const sender = senders.find((s) => s.id === e.target.value);
            if (sender) setPrintType(sender.defaultPrintType ?? "ENTRUST");
          }}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          {senders.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
              {s.isDefault ? " (기본)" : ""}
            </option>
          ))}
          <option value="">직접입력</option>
        </select>
        {manual && (
          <input
            name="senderNameSnapshot"
            required
            placeholder="발송인명 직접 입력"
            className="w-full mt-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        )}
      </div>
      <div>
        <label className="block text-xs text-slate-500 mb-1">출력형태</label>
        <select
          name="printType"
          required
          value={printType}
          onChange={(e) => setPrintType(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="ENTRUST">위탁출력</option>
          <option value="DIRECT">직접출력</option>
        </select>
      </div>
    </>
  );
}
