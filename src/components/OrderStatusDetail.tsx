"use client";

import { useState } from "react";
import { sizeLabel, progressLabelAdmin, formatDate, formatDateTime } from "@/lib/labels";

export type StatusDetailOrder = {
  id: string;
  orderNo: string;
  orderDate: string;
  collectedAt: string | null;
  size: string;
  progress: string;
  deliveredAt: string | null;
};

export function OrderStatusDetail({ orders }: { orders: StatusDetailOrder[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)} className="text-xs bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-2 py-1">
        주문상세
      </button>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl overflow-hidden shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <p className="text-sm font-medium text-slate-700">주문상세 ({orders.length}건)</p>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600 text-lg leading-none">
                &times;
              </button>
            </div>
            <div className="overflow-y-auto flex-1">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs sticky top-0">
                  <tr>
                    <th className="px-4 py-2 text-left">주문번호</th>
                    <th className="px-4 py-2 text-left">주문일자</th>
                    <th className="px-4 py-2 text-left">집화일자</th>
                    <th className="px-4 py-2 text-left">사이즈</th>
                    <th className="px-4 py-2 text-left">진행상태</th>
                    <th className="px-4 py-2 text-left">배송완료일시</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-2 font-mono">{o.orderNo}</td>
                      <td className="px-4 py-2">{formatDate(o.orderDate)}</td>
                      <td className="px-4 py-2">{o.collectedAt ? formatDate(o.collectedAt) : "-"}</td>
                      <td className="px-4 py-2">{sizeLabel[o.size] ?? o.size}</td>
                      <td className="px-4 py-2">{progressLabelAdmin[o.progress] ?? o.progress}</td>
                      <td className="px-4 py-2">{o.deliveredAt ? formatDateTime(o.deliveredAt) : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
