"use client";

import { useRef, useState } from "react";
import { checkLoginIdAvailable } from "@/lib/idCheck";

type Status = "idle" | "checking" | "available" | "duplicate";

// 희망 아이디 입력 시 타이핑을 멈추면(디바운스) 서버에 중복 여부를 물어보고 결과를 색으로 안내함 —
// 실제 제출 시점의 최종 검증은 각 서버 액션이 별도로 다시 하므로, 이건 어디까지나 사용자 안내용.
export function LoginIdField({
  name = "loginId",
  required = true,
  defaultValue = "",
  className,
}: {
  name?: string;
  required?: boolean;
  defaultValue?: string;
  className?: string;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const requestIdRef = useRef(0);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value.trim();
    clearTimeout(timerRef.current);
    if (!value) {
      setStatus("idle");
      return;
    }
    setStatus("checking");
    const myRequestId = ++requestIdRef.current;
    timerRef.current = setTimeout(() => {
      checkLoginIdAvailable(value).then((available) => {
        if (requestIdRef.current !== myRequestId) return; // 이미 다른 값으로 다시 입력 중이면 낡은 응답 무시
        setStatus(available ? "available" : "duplicate");
      });
    }, 400);
  }

  return (
    <div>
      <input name={name} required={required} defaultValue={defaultValue} onChange={handleChange} className={className} />
      {status === "checking" && <p className="text-xs text-slate-400 mt-1">중복 확인 중...</p>}
      {status === "available" && <p className="text-xs text-blue-600 mt-1">사용 가능합니다.</p>}
      {status === "duplicate" && <p className="text-xs text-brand-red mt-1">중복된 아이디입니다. 다른 아이디를 입력해주세요.</p>}
    </div>
  );
}
