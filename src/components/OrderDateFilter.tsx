"use client";

import { useState } from "react";

export function OrderDateFilter({
  from,
  to,
  useToday,
  unconfirmed,
}: {
  from: string;
  to: string;
  useToday: boolean;
  unconfirmed: boolean;
}) {
  const [today, setToday] = useState(useToday);
  const [onlyUnconfirmed, setOnlyUnconfirmed] = useState(unconfirmed);

  return (
    <>
      <div>
        <label className="block text-xs text-slate-500 mb-1">From</label>
        <input
          type="date"
          name="from"
          defaultValue={from}
          disabled={onlyUnconfirmed}
          onChange={() => setToday(false)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400"
        />
      </div>
      <div>
        <label className="block text-xs text-slate-500 mb-1">To</label>
        <input
          type="date"
          name="to"
          defaultValue={to}
          disabled={onlyUnconfirmed}
          onChange={() => setToday(false)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400"
        />
      </div>
      <label className="flex items-center gap-1.5 text-sm text-slate-600 pb-2">
        <input
          type="checkbox"
          name="today"
          value="1"
          checked={today}
          disabled={onlyUnconfirmed}
          onChange={(e) => setToday(e.target.checked)}
        />
        오늘자조회
      </label>
      <label className="flex items-center gap-1.5 text-sm text-slate-600 pb-2">
        <input
          type="checkbox"
          name="unconfirmed"
          value="1"
          checked={onlyUnconfirmed}
          onChange={(e) => setOnlyUnconfirmed(e.target.checked)}
        />
        미확정만 보기
      </label>
    </>
  );
}
