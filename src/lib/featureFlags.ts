import { prisma } from "@/lib/prisma";

// 화면설정(/operator/ui-settings)에서 켜고 끌 수 있는 "부가 버튼/기능" 목록의 기준(source of
// truth). 새 버튼을 이 시스템에 편입시키려면: 1) 여기 registry에 항목 추가, 2) 해당 버튼을
// 렌더링하는 곳에서 isFeatureEnabled(key)로 감싸기 — 그게 전부임(DB에 아무 것도 없으면 켜진
// 것으로 취급하므로 기존 화면은 그대로 동작함).
export const FEATURE_REGISTRY = [
  { key: "client.orders.new.excelUpload", screen: "고객사 · 주문등록", label: "엑셀업로드 버튼" },
  { key: "client.orders.new.bulkPrint", screen: "고객사 · 주문등록", label: "선택출력/전체출력 버튼" },
  { key: "client.orders.status.excelDownload", screen: "고객사 · 주문현황", label: "엑셀다운로드 버튼" },
  { key: "client.settlement.excelDownload", screen: "고객사 · 정산예정금액", label: "엑셀다운로드 버튼" },
  { key: "operator.orders.scan", screen: "운영자 · 주문처리", label: "송장스캔 버튼" },
  { key: "operator.orders.status.excelDownload", screen: "운영자 · 주문현황", label: "엑셀다운로드 버튼" },
  { key: "operator.settlements.manualEntry", screen: "운영자 · 정산관리", label: "+ 수기정산 추가하기 버튼" },
  { key: "operator.settlements.statementPrint", screen: "운영자 · 정산관리", label: "선택정산서/전체정산서 출력 버튼" },
  { key: "operator.settlements.excelDownload", screen: "운영자 · 정산관리", label: "엑셀다운로드 버튼" },
  { key: "operator.accounts.instantIssue", screen: "운영자 · 계정관리", label: "계정 즉시발급 폼" },
] as const;

export type FeatureKey = (typeof FEATURE_REGISTRY)[number]["key"];

// 여러 플래그를 한 화면에서 같이 쓰는 경우가 많아 한 번의 조회로 묶어서 가져옴 — DB에 행이 없는
// 키는 "켜짐"으로 취급(기본값 = 지금까지처럼 항상 보이던 상태)
export async function getFeatureFlags(keys: readonly string[]): Promise<Record<string, boolean>> {
  const rows = await prisma.featureFlag.findMany({ where: { key: { in: [...keys] } } });
  const byKey = new Map(rows.map((r) => [r.key, r.enabled]));
  return Object.fromEntries(keys.map((k) => [k, byKey.get(k) ?? true]));
}

export async function isFeatureEnabled(key: string): Promise<boolean> {
  const row = await prisma.featureFlag.findUnique({ where: { key } });
  return row?.enabled ?? true;
}
