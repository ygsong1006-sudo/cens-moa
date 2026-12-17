"use client";

import { useMemo, useState } from "react";
import { sizeLabel, printTypeLabel, printStatusLabel, progressLabelAdmin, progressColorClass } from "@/lib/labels";
import { OrderScanPanel } from "@/components/OrderScanPanel";
import { SubmitButton } from "@/components/SubmitButton";

export type ProcessOrder = {
  id: string;
  clientName: string;
  orderNo: string;
  orderDate: string;
  senderNameSnapshot: string;
  senderAddress: string | null;
  senderPhone: string | null;
  quantity: number;
  requestedSize: string;
  confirmedSize: string | null;
  printType: string;
  printStatus: string;
  barcodeNo: string | null;
  invoiceNo: string | null;
  labelCodes: string[]; // 박스별 운송장/바코드번호 전체(수량 2 이상이면 여러 개) — 송장스캔 매칭에 사용
  progress: string;
  issueReason: string | null;
  returnReason: string | null;
};

const SIZE_OPTIONS = Object.entries(sizeLabel);

type ActionFn = (formData: FormData) => void;

export function OrderProcessTable({
  orders,
  confirmDispatchAction,
  scanCollectAction,
  registerIssueAction,
  clearIssueAction,
  advanceShippingAction,
  clearReturnAction,
  printOrderAction,
  reprintSpecificLabelAction,
  scanEnabled = true,
}: {
  orders: ProcessOrder[];
  confirmDispatchAction: ActionFn;
  scanCollectAction: ActionFn;
  registerIssueAction: ActionFn;
  clearIssueAction: ActionFn;
  advanceShippingAction: ActionFn;
  clearReturnAction: ActionFn;
  printOrderAction: ActionFn;
  reprintSpecificLabelAction: ActionFn;
  scanEnabled?: boolean;
}) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [dispatchIds, setDispatchIds] = useState<Set<string>>(
    () => new Set(orders.filter((o) => o.progress === "REGISTERED" && !o.issueReason).map((o) => o.id))
  );
  const [scanOpen, setScanOpen] = useState(false);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(new Set());
  const [openSenderId, setOpenSenderId] = useState<string | null>(null);

  // 수량이 2 이상이면 박스마다 코드가 다르므로, 주문 하나당 박스 수만큼 스캔 대상을 만들되
  // 어느 박스든 하나만 스캔되면 그 주문 id를 매칭 처리함(주문 단위 집화완료는 그대로 유지)
  const scanTargets = useMemo(
    () =>
      orders.flatMap((o) =>
        o.labelCodes.length > 0
          ? o.labelCodes.map((code) => ({ id: o.id, code }))
          : o.barcodeNo || o.invoiceNo
          ? [{ id: o.id, code: (o.barcodeNo || o.invoiceNo)! }]
          : []
      ),
    [orders]
  );

  function toggleAll(checked: boolean) {
    setSelectedIds(checked ? new Set(orders.map((o) => o.id)) : new Set());
  }
  function toggleOne(id: string, checked: boolean) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }
  function toggleDispatch(id: string, checked: boolean) {
    setDispatchIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  const allChecked = orders.length > 0 && selectedIds.size === orders.length;

  return (
    <div className="space-y-3">
      <div>
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs">
                <tr>
                  <th className="px-3 py-2 text-left">
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleAll(!allChecked)}
                      className="cursor-pointer select-none inline-flex items-center gap-1"
                      title="전체선택/해제"
                    >
                      <input type="checkbox" checked={allChecked} onChange={(e) => toggleAll(e.target.checked)} onClick={(e) => e.stopPropagation()} />
                    </span>
                  </th>
                  <th className="px-3 py-2 text-left">고객명</th>
                  <th className="px-3 py-2 text-left">주문번호</th>
                  <th className="px-3 py-2 text-left">주문일자</th>
                  <th className="px-3 py-2 text-left">발송자명</th>
                  <th className="px-3 py-2 text-left">박스사이즈</th>
                  <th className="px-3 py-2 text-left">집화지시</th>
                  <th className="px-3 py-2 text-left">송장출력</th>
                  <th className="px-3 py-2 text-left">주문상태</th>
                  <th className="px-3 py-2 text-left">이슈등록</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => {
                  const isMatched = matchedIds.has(o.id);
                  return (
                    <tr key={o.id} className={isMatched ? "bg-emerald-100" : o.progress === "ISSUE" ? "bg-red-50/40" : undefined}>
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          form="process-form"
                          name="selectedIds"
                          value={o.id}
                          checked={selectedIds.has(o.id)}
                          onChange={(e) => toggleOne(o.id, e.target.checked)}
                        />
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">{o.clientName}</td>
                      <td className="px-3 py-2 font-mono">{o.orderNo}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-xs text-slate-500">{o.orderDate}</td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => setOpenSenderId(openSenderId === o.id ? null : o.id)}
                          className="text-brand-navy hover:underline"
                        >
                          {o.senderNameSnapshot}
                        </button>
                        {openSenderId === o.id && (
                          <div className="mt-1 text-xs text-slate-500 bg-slate-50 rounded-lg p-2 max-w-[220px]">
                            <p>{o.senderAddress ?? "주소 정보 없음"}</p>
                            <p>{o.senderPhone ?? "전화번호 없음"}</p>
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <select
                          form="process-form"
                          name={`size_${o.id}`}
                          defaultValue={o.confirmedSize ?? o.requestedSize}
                          className="rounded-lg border border-slate-300 px-2 py-1 text-xs"
                        >
                          {SIZE_OPTIONS.map(([code, label]) => (
                            <option key={code} value={code}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          form="process-form"
                          name="dispatchIds"
                          value={o.id}
                          checked={dispatchIds.has(o.id)}
                          onChange={(e) => toggleDispatch(o.id, e.target.checked)}
                          disabled={o.progress !== "REGISTERED"}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <form action={printOrderAction} className="flex items-center gap-1">
                          <input type="hidden" name="orderId" value={o.id} />
                          <span className="text-xs text-slate-400">{printStatusLabel[o.printStatus]}</span>
                          <SubmitButton className="text-xs bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-2 py-0.5" pendingText="출력중">
                            {o.printStatus === "PRINTED" ? (o.quantity > 1 ? "전체 재출력" : "재출력") : "출력"}
                          </SubmitButton>
                        </form>
                        {o.quantity > 1 && o.printStatus === "PRINTED" && (
                          <form action={reprintSpecificLabelAction} className="flex items-center gap-1 mt-1">
                            <input type="hidden" name="orderId" value={o.id} />
                            <input name="code" placeholder="운송장번호" className="w-24 rounded border border-slate-300 px-1 py-0.5 text-[11px]" />
                            <button type="submit" className="text-[11px] text-brand-navy hover:underline whitespace-nowrap">
                              지정 재출력
                            </button>
                          </form>
                        )}
                        <p className="text-xs text-slate-400 mt-0.5">{printTypeLabel[o.printType]}</p>
                      </td>
                      <td className="px-3 py-2">
                        {["COLLECTED", "IN_TRANSIT", "DELIVERED"].includes(o.progress) ? (
                          <details>
                            <summary className={`cursor-pointer text-xs px-2 py-0.5 rounded-full inline-block ${progressColorClass[o.progress]}`}>
                              {progressLabelAdmin[o.progress]}
                            </summary>
                            <ShippingControls orderId={o.id} progress={o.progress} advanceShippingAction={advanceShippingAction} />
                          </details>
                        ) : o.progress === "RETURNED" ? (
                          <details>
                            <summary className={`cursor-pointer text-xs px-2 py-0.5 rounded-full inline-block ${progressColorClass.RETURNED}`}>
                              {progressLabelAdmin.RETURNED}
                            </summary>
                            <div className="mt-1 text-xs text-slate-500 max-w-[160px] space-y-1">
                              <p>{o.returnReason}</p>
                              <form action={clearReturnAction}>
                                <input type="hidden" name="orderId" value={o.id} />
                                <SubmitButton className="text-slate-400 hover:underline" pendingText="처리중">
                                  반품해제
                                </SubmitButton>
                              </form>
                            </div>
                          </details>
                        ) : (
                          <span className={`text-xs px-2 py-0.5 rounded-full ${progressColorClass[o.progress]}`}>{progressLabelAdmin[o.progress]}</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {o.progress === "ISSUE" ? (
                          <div className="flex items-center gap-1">
                            <span className="text-xs text-red-600 max-w-[100px] truncate" title={o.issueReason ?? ""}>
                              {o.issueReason}
                            </span>
                            <form action={clearIssueAction}>
                              <input type="hidden" name="orderId" value={o.id} />
                              <SubmitButton className="text-xs text-slate-400 hover:underline" pendingText="처리중">
                                해제
                              </SubmitButton>
                            </form>
                          </div>
                        ) : (
                          <IssueMiniForm orderId={o.id} registerIssueAction={registerIssueAction} />
                        )}
                      </td>
                    </tr>
                  );
                })}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                      조회된 주문이 없습니다.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* process-form은 테이블을 감싸지 않는 별도 폼 — 테이블 안에 다시 <form>(송장출력/이슈등록)이 있어
            <form> 중첩(잘못된 HTML)이 되는 것을 막기 위함. 체크박스/사이즈 select는 form="process-form" 속성으로 연결됨.
            선택확정/전체확정 버튼은 SubmitButton(useFormStatus)이 가장 가까운 부모 form의 상태를 읽어야 하므로
            hidden input들과 함께 이 form의 실제 자식으로 둠(테이블 바로 아래라 시각적 위치는 그대로 유지됨) */}
        <form action={confirmDispatchAction} id="process-form" className="flex items-center gap-2 mt-3">
          {orders.map((o) => (
            <input key={o.id} type="hidden" name="allIds" value={o.id} />
          ))}
          <SubmitButton
            name="mode"
            value="selected"
            pendingText="처리 중..."
            onClick={() => {
              if (selectedIds.size === 0) {
                alert("선택한 주문이 없습니다.");
                return false;
              }
            }}
            className="text-sm bg-white border border-brand-navy text-brand-navy hover:bg-brand-navy/5 rounded-lg px-4 py-2"
          >
            선택확정
          </SubmitButton>
          <SubmitButton
            name="mode"
            value="all"
            pendingText="처리 중..."
            className="text-sm bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-4 py-2"
          >
            전체확정
          </SubmitButton>
          {scanEnabled && (
            <button
              type="button"
              onClick={() => setScanOpen((v) => !v)}
              className="text-sm bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-4 py-2"
            >
              송장스캔
            </button>
          )}
        </form>
      </div>

      {scanEnabled && scanOpen && (
        <div className="space-y-2">
          <OrderScanPanel targets={scanTargets} matchedIds={matchedIds} onMatch={(id) => setMatchedIds((prev) => new Set(prev).add(id))} onClose={() => setScanOpen(false)} />
          <form action={scanCollectAction}>
            {[...matchedIds].map((id) => (
              <input key={id} type="hidden" name="orderIds" value={id} />
            ))}
            <SubmitButton
              disabled={matchedIds.size === 0}
              pendingText="처리중..."
              className="text-sm bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-lg px-4 py-2"
            >
              스캔확인 {matchedIds.size}건 집화완료 처리
            </SubmitButton>
          </form>
        </div>
      )}
    </div>
  );
}

function IssueMiniForm({ orderId, registerIssueAction }: { orderId: string; registerIssueAction: ActionFn }) {
  return (
    <form action={registerIssueAction} className="flex items-center gap-1">
      <input type="hidden" name="orderId" value={orderId} />
      <input name="issueReason" maxLength={16} placeholder="이슈사유(16자)" className="w-24 rounded-lg border border-slate-300 px-1.5 py-1 text-xs" />
      <SubmitButton className="text-xs bg-brand-red hover:bg-brand-red/90 text-white rounded-lg px-1.5 py-1" pendingText="처리중">
        등록
      </SubmitButton>
    </form>
  );
}

function ShippingControls({ orderId, progress, advanceShippingAction }: { orderId: string; progress: string; advanceShippingAction: ActionFn }) {
  return (
    <div className="mt-1.5 flex flex-col gap-1.5">
      {progress === "COLLECTED" && (
        <form action={advanceShippingAction}>
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="target" value="IN_TRANSIT" />
          <SubmitButton className="text-xs text-brand-navy hover:underline" pendingText="처리중">
            배송중으로 변경
          </SubmitButton>
        </form>
      )}
      {(progress === "COLLECTED" || progress === "IN_TRANSIT") && (
        <form action={advanceShippingAction}>
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="target" value="DELIVERED" />
          <SubmitButton className="text-xs text-emerald-700 hover:underline" pendingText="처리중">
            배송완료로 변경
          </SubmitButton>
        </form>
      )}
      <form action={advanceShippingAction} className="flex items-center gap-1">
        <input type="hidden" name="orderId" value={orderId} />
        <input type="hidden" name="target" value="RETURNED" />
        <input name="returnReason" maxLength={16} placeholder="반품사유(16자)" className="w-20 rounded-lg border border-slate-300 px-1.5 py-1 text-xs" />
        <SubmitButton className="text-xs text-brand-red hover:underline" pendingText="처리중">
          반품등록
        </SubmitButton>
      </form>
    </div>
  );
}
