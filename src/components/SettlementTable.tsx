"use client";

import { useState } from "react";
import { sizeLabel, formatWon, formatDateTime } from "@/lib/labels";
import type { SettlementDayRow, ReturnSummaryRow } from "@/lib/settlement";
import { SIZES } from "@/lib/settlement";
import { SubmitButton } from "@/components/SubmitButton";

export function SettlementTable({
  rows,
  returnRows,
  totalBySize,
  grandTotal,
  month,
  confirmedClients,
  confirmSettlementAction,
  statementPrintEnabled = true,
}: {
  rows: SettlementDayRow[];
  returnRows: ReturnSummaryRow[];
  totalBySize: Record<string, number>;
  grandTotal: number;
  month: string;
  confirmedClients: Record<string, string>; // 행 key(고객사__일자) -> 확정일시(ISO)
  confirmSettlementAction: (formData: FormData) => void;
  statementPrintEnabled?: boolean;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  function toggle(clientId: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(clientId);
      else next.delete(clientId);
      return next;
    });
  }

  const allClientIds = [...new Set(rows.map((r) => r.clientId))];
  const allChecked = allClientIds.length > 0 && allClientIds.every((id) => selected.has(id));

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-3 py-2 text-left">
                  <input
                    type="checkbox"
                    checked={allChecked}
                    onChange={(e) => setSelected(e.target.checked ? new Set(allClientIds) : new Set())}
                    title="전체선택/해제"
                  />
                </th>
                <th className="px-3 py-2 text-left">고객명</th>
                <th className="px-3 py-2 text-left">주문일자</th>
                {SIZES.map((s) => (
                  <th key={s} className="px-3 py-2 text-right">
                    {sizeLabel[s]}
                  </th>
                ))}
                <th className="px-3 py-2 text-right">정산금액</th>
                <th className="px-3 py-2 text-left">확정상태</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.key}>
                  <td className="px-3 py-2">
                    <input type="checkbox" checked={selected.has(r.clientId)} onChange={(e) => toggle(r.clientId, e.target.checked)} />
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">{r.clientName}</td>
                  <td className="px-3 py-2">{r.day}</td>
                  {SIZES.map((s) => (
                    <td key={s} className="px-3 py-2 text-right">
                      {r.counts[s] || "-"}
                    </td>
                  ))}
                  <td className="px-3 py-2 text-right font-medium text-brand-navy">{formatWon(r.amount)}</td>
                  <td className="px-3 py-2">
                    {confirmedClients[r.key] ? (
                      <span className="text-xs bg-emerald-50 text-emerald-700 rounded-full px-2 py-0.5" title={formatDateTime(confirmedClients[r.key])}>
                        확정됨
                      </span>
                    ) : (
                      <span className="text-xs bg-slate-100 text-slate-500 rounded-full px-2 py-0.5">미확정</span>
                    )}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={SIZES.length + 5} className="px-4 py-8 text-center text-slate-400">
                    조회된 정산 실적이 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr className="bg-brand-surface font-semibold">
                  <td className="px-3 py-2" colSpan={2}>
                    합계
                  </td>
                  <td className="px-3 py-2"></td>
                  {SIZES.map((s) => (
                    <td key={s} className="px-3 py-2 text-right">
                      {totalBySize[s]}
                    </td>
                  ))}
                  <td className="px-3 py-2 text-right text-brand-navy">{formatWon(grandTotal)}</td>
                  <td className="px-3 py-2"></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {returnRows.length > 0 && (
        <div className="bg-white rounded-2xl border border-amber-200 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-amber-100 bg-amber-50/60">
            <p className="text-sm font-medium text-amber-800">반품 현황 (정산 수량/금액에서 제외됨)</p>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-3 py-2 text-left">고객명</th>
                <th className="px-3 py-2 text-right">반품 수량</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {returnRows.map((r) => (
                <tr key={r.clientId}>
                  <td className="px-3 py-2">{r.clientName}</td>
                  <td className="px-3 py-2 text-right">{r.qty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        <form action={confirmSettlementAction}>
          <input type="hidden" name="month" value={month} />
          {[...selected].map((id) => (
            <input key={id} type="hidden" name="clientIds" value={id} />
          ))}
          <SubmitButton
            disabled={selected.size === 0}
            pendingText="확정 중..."
            className="text-sm bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-lg px-4 py-2"
          >
            선택 정산확정
          </SubmitButton>
        </form>
        {statementPrintEnabled && (
          <>
            <form action="/operator/settlements/statement" method="get" target="_blank">
              <input type="hidden" name="month" value={month} />
              {[...selected].map((id) => (
                <input key={id} type="hidden" name="clientIds" value={id} />
              ))}
              <button type="submit" disabled={selected.size === 0} className="text-sm bg-white border border-brand-navy text-brand-navy hover:bg-brand-navy/5 disabled:opacity-40 rounded-lg px-4 py-2">
                선택정산서 출력
              </button>
            </form>
            <form action="/operator/settlements/statement" method="get" target="_blank">
              <input type="hidden" name="month" value={month} />
              {allClientIds.map((id) => (
                <input key={id} type="hidden" name="clientIds" value={id} />
              ))}
              <button type="submit" disabled={allClientIds.length === 0} className="text-sm bg-brand-navy hover:bg-brand-navy-dark disabled:opacity-40 text-white rounded-lg px-4 py-2">
                전체정산서 출력
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
