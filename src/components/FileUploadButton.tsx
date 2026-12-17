"use client";

import { useId, useState } from "react";

// 브라우저 기본 파일 입력("파일 선택 / 선택된 파일 없음")은 눈에 잘 안 띄어서, 버튼 모양의
// label + 숨긴 input[type=file] 조합으로 감싸고 선택된 파일명을 별도로 표시함.
export function FileUploadButton({
  name,
  accept,
  required,
  buttonLabel = "파일 등록",
  className = "",
}: {
  name: string;
  accept?: string;
  required?: boolean;
  buttonLabel?: string;
  className?: string;
}) {
  const id = useId();
  const [fileName, setFileName] = useState<string | null>(null);

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <label
        htmlFor={id}
        className="shrink-0 cursor-pointer text-xs bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-3 py-2 font-medium transition"
      >
        {buttonLabel}
      </label>
      <input
        id={id}
        type="file"
        name={name}
        accept={accept}
        required={required}
        className="sr-only"
        onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
      />
      <span className="text-xs text-slate-500 truncate">{fileName ?? "선택된 파일 없음"}</span>
    </div>
  );
}
