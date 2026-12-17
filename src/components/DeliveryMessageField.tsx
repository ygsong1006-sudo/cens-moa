"use client";

import { useState } from "react";

const PRESETS = [
  "문 앞에 놓아주세요",
  "경비실에 맡겨주세요",
  "택배함에 넣어주세요",
  "부재시 연락 부탁드려요",
  "배송 전 미리 연락주세요",
  "빠른 배송 부탁드려요",
];

export function DeliveryMessageField({ name = "deliveryMessage", defaultValue = "" }: { name?: string; defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue);
  const isCustom = value !== "" && !PRESETS.includes(value);

  return (
    <div>
      <label className="block text-xs text-slate-500 mb-1">배송메시지</label>
      <select
        value={PRESETS.includes(value) ? value : isCustom ? "__custom__" : ""}
        onChange={(e) => {
          if (e.target.value === "__custom__") return;
          setValue(e.target.value);
        }}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm mb-1.5"
      >
        <option value="">선택 안 함</option>
        {PRESETS.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
        <option value="__custom__">직접입력</option>
      </select>
      {(isCustom || value === "") && (
        <input
          type="text"
          value={isCustom ? value : ""}
          onChange={(e) => setValue(e.target.value)}
          placeholder="직접 입력 (선택사항)"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
      )}
      <input type="hidden" name={name} value={value} />
    </div>
  );
}
