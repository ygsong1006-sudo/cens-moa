"use client";

import { useEffect, useRef } from "react";

// ErrorBanner와 달리 화면에 배너를 띄우는 것과 동시에 브라우저 alert() 팝업도 띄움 —
// 선택출력/직접출력 동시선택처럼 사용자가 바로 알아채야 하는 안내에 사용
export function AlertBanner({ message }: { message?: string }) {
  const shown = useRef<string | null>(null);

  useEffect(() => {
    if (message && shown.current !== message) {
      shown.current = message;
      alert(message);
    }
  }, [message]);

  if (!message) return null;
  return (
    <div className="bg-brand-red/5 border border-brand-red/20 text-brand-red text-sm rounded-xl px-4 py-3">
      {message}
    </div>
  );
}
