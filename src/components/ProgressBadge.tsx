import { progressLabel, progressColorClass, formatDateTime } from "@/lib/labels";
import type { OrderProgress } from "@prisma/client";

export function ProgressBadge({
  progress,
  issueReason,
  returnReason,
  deliveredAt,
}: {
  progress: OrderProgress;
  issueReason?: string | null;
  returnReason?: string | null;
  deliveredAt?: Date | null;
}) {
  if (progress === "REGISTERED") {
    return null;
  }
  if (progress === "ISSUE") {
    return (
      <details>
        <summary className={`cursor-pointer text-xs px-2 py-0.5 rounded-full inline-block ${progressColorClass[progress]}`}>
          {progressLabel[progress]}
        </summary>
        <p className="text-xs text-slate-500 mt-1 max-w-[220px]">{issueReason ?? "사유 미등록"}</p>
      </details>
    );
  }
  if (progress === "RETURNED") {
    return (
      <details>
        <summary className={`cursor-pointer text-xs px-2 py-0.5 rounded-full inline-block ${progressColorClass[progress]}`}>
          {progressLabel[progress]}
        </summary>
        <p className="text-xs text-slate-500 mt-1 max-w-[220px]">{returnReason ?? "사유 미등록"}</p>
      </details>
    );
  }
  if (progress === "DELIVERED") {
    return (
      <span className={`text-xs px-2 py-0.5 rounded-full ${progressColorClass[progress]}`}>
        {progressLabel[progress]}
        {deliveredAt ? ` (${formatDateTime(deliveredAt)})` : ""}
      </span>
    );
  }
  return <span className={`text-xs px-2 py-0.5 rounded-full ${progressColorClass[progress]}`}>{progressLabel[progress]}</span>;
}
