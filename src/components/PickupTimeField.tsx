"use client";

import { useState } from "react";

// 집화예정시간을 자유 텍스트로 받으면 기사마다 표기가 제각각이라(오전/오후, 24시 등) 정렬 로직이
// 깨질 수 있어서, <input type="time">(24시간 표기 고정)로만 입력받고 "HH:MM, HH:MM" 형식으로 저장함.
// 1차/2차 집화처럼 여러 시간대가 있을 수 있어 항목을 여러 개 추가할 수 있게 함.
function parseTimes(value: string): string[] {
  const matches = [...value.matchAll(/(\d{1,2}):(\d{2})/g)];
  if (matches.length === 0) return [""];
  return matches.map((m) => `${m[1].padStart(2, "0")}:${m[2]}`);
}

export function PickupTimeField({ name = "timeNote", defaultValue = "" }: { name?: string; defaultValue?: string }) {
  const [times, setTimes] = useState<string[]>(() => parseTimes(defaultValue));

  function updateTime(i: number, value: string) {
    setTimes((prev) => prev.map((t, idx) => (idx === i ? value : t)));
  }
  function addTime() {
    setTimes((prev) => [...prev, ""]);
  }
  function removeTime(i: number) {
    setTimes((prev) => prev.filter((_, idx) => idx !== i));
  }

  const joined = times.filter(Boolean).join(", ");

  return (
    <div>
      <input type="hidden" name={name} value={joined} />
      <div className="space-y-1.5">
        {times.map((t, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <input
              type="time"
              value={t}
              onChange={(e) => updateTime(i, e.target.value)}
              className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
            />
            {times.length > 1 && (
              <button type="button" onClick={() => removeTime(i)} className="text-xs text-brand-red hover:underline">
                삭제
              </button>
            )}
          </div>
        ))}
        <button type="button" onClick={addTime} className="text-xs text-brand-navy hover:underline">
          + 집화시간 추가
        </button>
      </div>
    </div>
  );
}
