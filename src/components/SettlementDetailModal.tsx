"use client";

import { useState } from "react";
import { sizeLabel, formatWon } from "@/lib/labels";

export type SettlementDetailRow = {
  orderNo: string;
  invoiceNo: string | null;
  barcodeNo: string | null;
  senderName: string;
  recipientName: string;
  size: string;
  amount: number;
};

export function SettlementDetailModal({ day, dayLabel, rows }: { day: string; dayLabel: string; rows: SettlementDetailRow[] }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="text-xs text-brand-navy hover:underline">
        상세보기
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl overflow-hidden shadow-xl w-full max-w-3xl max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <p className="text-sm font-medium text-slate-700">{dayLabel} 정산 상세</p>
              <div className="flex items-center gap-3">
                <a
                  href={`/client/settlement/detail-download?day=${encodeURIComponent(day)}`}
                  className="text-xs bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-3 py-1.5"
                >
                  엑셀다운로드
                </a>
                <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600 text-lg leading-none">
                  &times;
                </button>
              </div>
            </div>
            <div className="overflow-y-auto p-5">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs">
                  <tr>
                    <th className="px-3 py-2 text-left">주문일자</th>
                    <th className="px-3 py-2 text-left">주문번호</th>
                    <th className="px-3 py-2 text-left">송장번호</th>
                    <th className="px-3 py-2 text-left">발송인</th>
                    <th className="px-3 py-2 text-left">수신인</th>
                    <th className="px-3 py-2 text-left">사이즈</th>
                    <th className="px-3 py-2 text-right">정산금액</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => (
                    <tr key={r.orderNo}>
                      <td className="px-3 py-2">{dayLabel}</td>
                      <td className="px-3 py-2 font-mono">{r.orderNo}</td>
                      <td className="px-3 py-2 font-mono text-xs">{r.invoiceNo ?? r.barcodeNo ?? "-"}</td>
                      <td className="px-3 py-2">{r.senderName}</td>
                      <td className="px-3 py-2">{r.recipientName}</td>
                      <td className="px-3 py-2">{sizeLabel[r.size] ?? r.size}</td>
                      <td className="px-3 py-2 text-right">{formatWon(r.amount)}</td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                        상세 내역이 없습니다.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
