"use client";

import { useState } from "react";
import { sizeLabel, formatWon } from "@/lib/labels";
import { SubmitButton } from "@/components/SubmitButton";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import type { IssueOrderRow, ManualSettlementRow } from "@/lib/settlement";

type Client = { id: string; name: string };

type Prefill = { clientId: string; label: string; amount: string; reason: string };

const BLANK: Prefill = { clientId: "", label: "", amount: "", reason: "" };

export function ManualSettlementPanel({
  clients,
  month,
  issueOrders,
  manualItems,
  addManualSettlementItemAction,
  deleteManualSettlementItemAction,
  manualEntryEnabled = true,
}: {
  clients: Client[];
  month: string;
  issueOrders: IssueOrderRow[];
  manualItems: ManualSettlementRow[];
  addManualSettlementItemAction: (formData: FormData) => Promise<void>;
  deleteManualSettlementItemAction: (formData: FormData) => Promise<void>;
  manualEntryEnabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [prefill, setPrefill] = useState<Prefill>(BLANK);

  function openFor(prefillValues: Prefill) {
    setPrefill(prefillValues);
    setOpen(true);
  }

  return (
    <div className="space-y-3">
      {issueOrders.length > 0 && (
        <div className="bg-white rounded-2xl border border-amber-200 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-amber-100 bg-amber-50/60">
            <p className="text-sm font-medium text-amber-800">이슈처리 항목 ({issueOrders.length}건) — 정산 포함 여부를 판단해 주세요</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs">
                <tr>
                  <th className="px-3 py-2 text-left">고객명</th>
                  <th className="px-3 py-2 text-left">주문번호</th>
                  <th className="px-3 py-2 text-left">주문일자</th>
                  <th className="px-3 py-2 text-left">품명</th>
                  <th className="px-3 py-2 text-left">수령인</th>
                  <th className="px-3 py-2 text-left">사이즈</th>
                  <th className="px-3 py-2 text-left">이슈사유</th>
                  <th className="px-3 py-2 text-right">참고금액</th>
                  <th className="px-3 py-2 text-left">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {issueOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-3 py-2 whitespace-nowrap">{o.clientName}</td>
                    <td className="px-3 py-2 font-mono">{o.orderNo}</td>
                    <td className="px-3 py-2">{o.orderDate}</td>
                    <td className="px-3 py-2">{o.productName}</td>
                    <td className="px-3 py-2">{o.recipientName}</td>
                    <td className="px-3 py-2">{sizeLabel[o.size] ?? o.size}</td>
                    <td className="px-3 py-2 text-slate-500">{o.issueReason ?? "-"}</td>
                    <td className="px-3 py-2 text-right">{formatWon(o.suggestedAmount)}</td>
                    <td className="px-3 py-2">
                      {manualEntryEnabled && (
                        <button
                          type="button"
                          onClick={() =>
                            openFor({
                              clientId: o.clientId,
                              label: `${o.orderNo} ${o.productName}`,
                              amount: String(o.suggestedAmount),
                              reason: `이슈처리 건 정산포함: ${o.issueReason ?? ""}`,
                            })
                          }
                          className="text-xs bg-amber-600 hover:bg-amber-700 text-white rounded-lg px-2 py-1 whitespace-nowrap"
                        >
                          정산항목으로 추가
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
          <p className="text-sm font-medium text-slate-700">수기정산 항목</p>
          {manualEntryEnabled && (
            <button type="button" onClick={() => openFor(BLANK)} className="text-xs bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-3 py-1.5">
              + 수기정산 추가하기
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-3 py-2 text-left">고객명</th>
                <th className="px-3 py-2 text-left">정산항목</th>
                <th className="px-3 py-2 text-right">정산금액</th>
                <th className="px-3 py-2 text-left">신청사유</th>
                <th className="px-3 py-2 text-left">상태</th>
                <th className="px-3 py-2 text-left">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {manualItems.map((m) => (
                <tr key={m.id}>
                  <td className="px-3 py-2 whitespace-nowrap">{m.clientName}</td>
                  <td className="px-3 py-2">{m.label}</td>
                  <td className="px-3 py-2 text-right font-medium text-brand-navy">{formatWon(m.amount)}</td>
                  <td className="px-3 py-2 text-slate-500">{m.reason}</td>
                  <td className="px-3 py-2">
                    {m.confirmed ? (
                      <span className="text-xs bg-emerald-50 text-emerald-700 rounded-full px-2 py-0.5">확정됨</span>
                    ) : (
                      <span className="text-xs bg-slate-100 text-slate-500 rounded-full px-2 py-0.5">미확정</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {!m.confirmed && (
                      <form action={deleteManualSettlementItemAction}>
                        <input type="hidden" name="id" value={m.id} />
                        <ConfirmSubmitButton confirmMessage={`'${m.label}' 수기정산 항목을 삭제하시겠습니까?`} className="text-xs text-brand-red hover:underline">
                          삭제
                        </ConfirmSubmitButton>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
              {manualItems.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                    등록된 수기정산 항목이 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="px-4 py-2 text-xs text-slate-400 border-t border-slate-100">
          * 미확정 항목은 정산확정 시 해당 고객사의 조정금액에 합산됩니다. 확정된 항목은 삭제할 수 없습니다.
        </p>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl overflow-hidden shadow-xl w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <p className="text-sm font-medium text-slate-700">수기정산 항목 추가 ({month})</p>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600 text-lg leading-none">
                &times;
              </button>
            </div>
            <form
              action={async (fd) => {
                await addManualSettlementItemAction(fd);
                setOpen(false);
              }}
              className="p-5 space-y-3"
            >
              <input type="hidden" name="month" value={month} />
              <div>
                <label className="block text-xs text-slate-500 mb-1">고객사</label>
                <select name="clientId" required defaultValue={prefill.clientId} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  <option value="">선택</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">정산항목</label>
                <input name="label" required defaultValue={prefill.label} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">정산금액</label>
                <input name="amount" type="number" required defaultValue={prefill.amount} placeholder="차감 조정은 음수로 입력" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">신청사유</label>
                <textarea name="reason" required defaultValue={prefill.reason} rows={2} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <SubmitButton pendingText="추가 중..." className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg py-2 text-sm font-medium">
                추가
              </SubmitButton>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
