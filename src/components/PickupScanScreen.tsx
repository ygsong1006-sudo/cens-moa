"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { DecodeHintType, BarcodeFormat } from "@zxing/library";
import { sizeLabel } from "@/lib/labels";
import { SubmitButton } from "@/components/SubmitButton";

// id는 박스 단위로 유일함(수량 2 이상이면 한 주문에 여러 박스/행이 생김) — 스캔 매칭과 화면 표시는
// 박스 단위로 하되, 집화완료 처리(완료 버튼)는 orderId 기준으로 중복 없이 묶어서 처리함
type Item = {
  id: string;
  orderId: string;
  orderNo: string;
  boxLabel?: string; // 예: "1/2" — 수량이 2 이상일 때만 표시
  size: string;
  barcodeNo: string | null;
  invoiceNo: string | null;
};

type ScanMode = "BARCODE" | "INVOICE";

export function PickupScanScreen({
  clientName,
  items,
  completeAction,
}: {
  clientName: string;
  items: Item[];
  completeAction: (formData: FormData) => void;
}) {
  const [mode, setMode] = useState<ScanMode>("BARCODE");
  const [matched, setMatched] = useState<Set<string>>(new Set());
  // getUserMedia는 보안 컨텍스트(HTTPS 또는 localhost)에서만 동작함 — 수거기사가 모바일에서 사설 IP로
  // HTTP 접속하면 여기서 조용히 실패해 화면이 검게 남을 수 있어, 마운트 시점에 바로 원인을 판단해둠
  const [cameraError, setCameraError] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    if (!window.isSecureContext) return "카메라는 보안 접속(HTTPS)에서만 사용할 수 있습니다. 스캔 없이 아래 확인 버튼으로 집화를 완료할 수 있습니다.";
    if (!navigator.mediaDevices?.getUserMedia) return "이 브라우저에서는 카메라를 지원하지 않습니다. 스캔 없이 아래 확인 버튼으로 집화를 완료할 수 있습니다.";
    return null;
  });
  const [lastScan, setLastScan] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const modeRef = useRef(mode);
  const itemsRef = useRef(items);
  const matchedRef = useRef(matched);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  useEffect(() => {
    matchedRef.current = matched;
  }, [matched]);

  useEffect(() => {
    if (cameraError) return; // 보안 컨텍스트/브라우저 미지원으로 애초에 카메라를 켤 수 없는 경우
    let controls: { stop: () => void } | undefined;
    let cancelled = false;

    try {
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.CODE_128,
        BarcodeFormat.ITF,
        BarcodeFormat.CODE_39,
        BarcodeFormat.EAN_13,
      ]);
      const reader = new BrowserMultiFormatReader(hints);

      reader
        .decodeFromConstraints({ video: { facingMode: "environment" } }, videoRef.current!, (result) => {
          if (cancelled || !result) return;
          const text = result.getText();
          setLastScan(text);
          const codeField = modeRef.current === "BARCODE" ? "barcodeNo" : "invoiceNo";
          const hit = itemsRef.current.find((it) => it[codeField] === text && !matchedRef.current.has(it.id));
          if (hit) {
            setMatched((prev) => new Set(prev).add(hit.id));
          }
        })
        .then((c) => {
          if (cancelled) c.stop();
          else controls = c;
        })
        .catch((err) => {
          if (!cancelled) setCameraError(`카메라를 사용할 수 없습니다. (${err instanceof Error ? err.message : "알 수 없는 오류"}) 스캔 없이 아래 확인 버튼으로 집화를 완료할 수 있습니다.`);
        });
    } catch (err) {
      setCameraError(`카메라 초기화 중 오류가 발생했습니다. (${err instanceof Error ? err.message : "알 수 없는 오류"})`);
    }

    return () => {
      cancelled = true;
      controls?.stop();
    };
  }, []);

  return (
    <div className="p-4 space-y-4">
      <div>
        <p className="text-xs text-slate-400">집화스캔 (선택)</p>
        <p className="text-lg font-bold text-brand-navy">{clientName}</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-3">
        <div className="flex items-center gap-2 text-sm">
          <label className="flex items-center gap-1.5 py-2 px-1">
            <input type="radio" name="scanMode" checked={mode === "BARCODE"} onChange={() => setMode("BARCODE")} />
            바코드 (위탁출력)
          </label>
          <label className="flex items-center gap-1.5 py-2 px-1">
            <input type="radio" name="scanMode" checked={mode === "INVOICE"} onChange={() => setMode("INVOICE")} />
            운송장 (직접출력)
          </label>
        </div>

        <div className="relative bg-black rounded-xl overflow-hidden aspect-video">
          <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
        </div>

        {cameraError && (
          <p className="text-xs text-brand-red bg-brand-red/5 rounded-lg px-3 py-2">{cameraError}</p>
        )}
        {!cameraError && lastScan && (
          <p className="text-xs text-slate-400">마지막 스캔값: <span className="font-mono">{lastScan}</span></p>
        )}
        <p className="text-xs text-slate-400">
          스캔된 값이 아래 목록의 코드와 일치하면 해당 항목이 초록색으로 표시됩니다. 집화스캔은 선택사항이며, 하지 않아도 확인 버튼으로 집화완료 처리할 수 있습니다.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
          <p className="text-sm font-medium text-slate-700">집화 물량 ({items.length}건)</p>
          <p className="text-xs text-slate-400">스캔확인 {matched.size}/{items.length}</p>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs">
            <tr>
              <th className="px-3 py-2 text-left">주문번호</th>
              <th className="px-3 py-2 text-left">사이즈</th>
              <th className="px-3 py-2 text-left">{mode === "BARCODE" ? "바코드" : "운송장번호"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((it) => {
              const isMatched = matched.has(it.id);
              const code = mode === "BARCODE" ? it.barcodeNo : it.invoiceNo;
              return (
                <tr key={it.id} className={isMatched ? "bg-emerald-100" : undefined}>
                  <td className="px-3 py-2 font-mono">
                    {it.orderNo}
                    {it.boxLabel && <span className="text-slate-400"> ({it.boxLabel})</span>}
                  </td>
                  <td className="px-3 py-2">{sizeLabel[it.size] ?? it.size}</td>
                  <td className="px-3 py-2 font-mono text-xs">{code ?? "-"}</td>
                </tr>
              );
            })}
            {items.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-slate-400">
                  집화할 물량이 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {items.length === 0 ? (
        <div className="space-y-2">
          <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-xl px-4 py-3 text-center">
            처리할 물량이 없습니다. 이미 처리되었거나, 다른 기사가 먼저 처리했을 수 있습니다.
          </div>
          <a href="/driver" className="block text-center bg-brand-navy hover:bg-brand-navy-dark text-white rounded-xl py-3 text-sm font-bold">
            메인으로 돌아가기
          </a>
        </div>
      ) : (
        <>
          <form action={completeAction}>
            {[...new Set(items.map((it) => it.orderId))].map((orderId) => (
              <input key={orderId} type="hidden" name="orderIds" value={orderId} />
            ))}
            <SubmitButton pendingText="처리 중..." className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white rounded-xl py-3 text-sm font-bold">
              확인 ({clientName} 집화완료 처리)
            </SubmitButton>
          </form>
          <a href="/driver" className="block text-center text-xs text-slate-400 hover:underline">
            메인으로 돌아가기
          </a>
        </>
      )}
    </div>
  );
}
