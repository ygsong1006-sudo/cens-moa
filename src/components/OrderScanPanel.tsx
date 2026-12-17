"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { DecodeHintType, BarcodeFormat } from "@zxing/library";

type ScanTarget = { id: string; code: string };

export function OrderScanPanel({
  targets,
  matchedIds,
  onMatch,
  onClose,
}: {
  targets: ScanTarget[];
  matchedIds: Set<string>;
  onMatch: (id: string) => void;
  onClose: () => void;
}) {
  // getUserMedia는 보안 컨텍스트(HTTPS 또는 localhost)에서만 지원됨 — 사설 IP로 접속하는
  // 모바일(수거기사폰 등)에서 HTTP로 열면 여기서 조용히 실패해 화면이 그냥 검게 남을 수 있어서,
  // 마운트 시점에 바로 원인을 판단해둠(useEffect 안에서 setState하면 린트 경고 대상이라 lazy init으로 처리)
  const [cameraError, setCameraError] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    if (!window.isSecureContext) return "카메라는 보안 접속(HTTPS)에서만 사용할 수 있습니다. 관리자에게 HTTPS 주소를 요청해 주세요.";
    if (!navigator.mediaDevices?.getUserMedia) return "이 브라우저에서는 카메라를 지원하지 않습니다.";
    return null;
  });
  const [lastScan, setLastScan] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const targetsRef = useRef(targets);
  const matchedRef = useRef(matchedIds);
  useEffect(() => {
    targetsRef.current = targets;
  }, [targets]);
  useEffect(() => {
    matchedRef.current = matchedIds;
  }, [matchedIds]);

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
          const hit = targetsRef.current.find((t) => t.code === text && !matchedRef.current.has(t.id));
          if (hit) onMatch(hit.id);
        })
        .then((c) => {
          if (cancelled) c.stop();
          else controls = c;
        })
        .catch((err) => {
          if (!cancelled) setCameraError(`카메라를 사용할 수 없습니다. (${err instanceof Error ? err.message : "알 수 없는 오류"})`);
        });
    } catch (err) {
      setCameraError(`카메라 초기화 중 오류가 발생했습니다. (${err instanceof Error ? err.message : "알 수 없는 오류"})`);
    }

    return () => {
      cancelled = true;
      controls?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="bg-white rounded-2xl border border-brand-navy/30 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-700">송장스캔 — 스캔된 값과 일치하는 주문이 목록에서 초록색으로 표시됩니다</p>
        <button type="button" onClick={onClose} className="text-xs text-slate-400 hover:text-slate-600">
          닫기
        </button>
      </div>
      <div className="relative bg-black rounded-xl overflow-hidden" style={{ height: 220 }}>
        <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
      </div>
      {cameraError && <p className="text-xs text-brand-red bg-brand-red/5 rounded-lg px-3 py-2">{cameraError}</p>}
      {!cameraError && lastScan && (
        <p className="text-xs text-slate-400">
          마지막 스캔값: <span className="font-mono">{lastScan}</span>
        </p>
      )}
      <p className="text-xs text-slate-400">
        매칭 {matchedIds.size}/{targets.length}건
      </p>
    </div>
  );
}
