export const sizeLabel: Record<string, string> = {
  XS: "극소형",
  S: "소형",
  M: "중형",
  L1: "대1형",
  L2: "대2형",
  IRREGULAR: "이형",
};

export const printTypeLabel: Record<string, string> = {
  DIRECT: "직접출력",
  ENTRUST: "위탁출력",
};

export const printStatusLabel: Record<string, string> = {
  UNPRINTED: "미출력",
  PRINTED: "출력완료",
};

// 고객 화면에 표시되는 라벨. REGISTERED(관리자 집화확정 전)는 의도적으로 빈 문자열 — 아직 아무 진행상태도 없음을 의미
export const progressLabel: Record<string, string> = {
  REGISTERED: "",
  COLLECTING: "집화중",
  COLLECTED: "집화완료",
  IN_TRANSIT: "배송중",
  DELIVERED: "배송완료",
  ISSUE: "배송이슈",
  RETURNED: "반품",
};

// 관리자 웹 "주문처리/주문현황" 화면에서 쓰는 라벨 — REGISTERED=주문접수, COLLECTING=집화지시,
// COLLECTED=집화완료, ISSUE=이슈처리. IN_TRANSIT/DELIVERED은 이후 배송 단계라 문구 그대로 사용.
export const progressLabelAdmin: Record<string, string> = {
  REGISTERED: "주문접수",
  COLLECTING: "집화지시",
  COLLECTED: "집화완료",
  IN_TRANSIT: "배송중",
  DELIVERED: "배송완료",
  ISSUE: "이슈처리",
  RETURNED: "반품",
};

// 진행상태 배지 색상 — 관리자/고객 화면이 서로 다른 규칙을 쓰지 않도록 공용으로 사용
export const progressColorClass: Record<string, string> = {
  REGISTERED: "bg-slate-100 text-slate-600",
  COLLECTING: "bg-amber-50 text-amber-700",
  COLLECTED: "bg-emerald-50 text-emerald-700",
  IN_TRANSIT: "bg-amber-50 text-amber-700",
  DELIVERED: "bg-emerald-50 text-emerald-700",
  ISSUE: "bg-red-50 text-red-700",
  RETURNED: "bg-slate-200 text-slate-700",
};

// 고객이 스스로 주문을 수정/삭제할 수 있는 유일한 상태
export const CUSTOMER_EDITABLE_PROGRESS = "REGISTERED";

export const billingStatusLabel: Record<string, string> = {
  REQUESTED: "신청",
  APPROVED: "완료",
  REJECTED: "반려",
};

export const userStatusLabel: Record<string, string> = {
  PENDING: "승인대기",
  ACTIVE: "승인완료",
  REJECTED: "승인거부",
  INACTIVE: "계정비활성화",
};

export const roleLabel: Record<string, string> = {
  CLIENT: "고객사",
  OPERATOR: "관리자",
  DRIVER: "수거기사",
  SUPER_ADMIN: "슈퍼관리자",
};

export const registerModeLabel: Record<string, string> = {
  DIRECT: "직접등록",
  API_AUTO: "API 자동수신",
};

export const rangeTypeLabel: Record<string, string> = {
  NORMAL: "일반 대역",
  GUARANTEED: "도착보장 대역",
};

export function formatWon(n: number) {
  return n.toLocaleString("ko-KR") + "원";
}

export function formatDate(d: Date | string | null | undefined) {
  if (!d) return "-";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("ko-KR", { year: "2-digit", month: "2-digit", day: "2-digit" }).replace(/\. /g, ".").replace(/\.$/, "");
}

export function formatDateTime(d: Date | string | null | undefined) {
  if (!d) return "-";
  const date = typeof d === "string" ? new Date(d) : d;
  return (
    date.toLocaleDateString("ko-KR", { year: "2-digit", month: "2-digit", day: "2-digit" }).replace(/\. /g, ".").replace(/\.$/, "") +
    " " +
    date.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false })
  );
}

export function todayStr() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}
