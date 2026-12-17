"use client";

import { useFormStatus } from "react-dom";

// 폼 제출 중 버튼을 비활성화하고 "처리 중..."으로 바꿔 처리 여부를 명확히 보여줌.
// 반드시 <form> 내부에서 사용해야 함(useFormStatus는 가장 가까운 부모 form의 상태를 읽음).
export function SubmitButton({
  children,
  pendingText = "처리 중...",
  className,
  disabled,
  name,
  value,
  onClick,
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
  disabled?: boolean;
  name?: string;
  value?: string;
  // 제출 전 클라이언트 쪽에서 유효성을 확인해야 할 때(예: 선택된 항목이 없으면 알림 후 막기) 사용 —
  // false를 반환하면 제출을 막음
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => boolean | void;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={disabled || pending}
      onClick={(e) => {
        if (onClick && onClick(e) === false) {
          e.preventDefault();
        }
      }}
      className={`${className ?? ""} disabled:opacity-60 disabled:cursor-not-allowed`}
    >
      {pending ? pendingText : children}
    </button>
  );
}
