import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/labels";
import type { SizeCode } from "@prisma/client";

export const SIZES: SizeCode[] = ["XS", "S", "M", "L1", "L2", "IRREGULAR"];

export type SettlementOrderDetail = {
  id: string;
  size: SizeCode;
  quantity: number;
  amount: number;
};

export type SettlementDayRow = {
  key: string;
  clientId: string;
  clientName: string;
  day: string;
  counts: Record<string, number>;
  amount: number;
  // 이 날짜에 포함된 주문 목록 — 확정 스냅샷과 비교해 "이미 확정된 주문"과 "확정 이후 새로
  // 집화완료된 주문"을 구분해내기 위함. 이미 확정 스냅샷으로 고정된 행(frozen row)은 빈 배열.
  orders: SettlementOrderDetail[];
};

export type ReturnSummaryRow = {
  clientId: string;
  clientName: string;
  qty: number;
};

type FrozenDayEntry = { day: string; counts: Record<string, number>; amount: number; orderIds: string[] };

// 지정 기간 내 집화완료(collectedAt 존재 + confirmedSize 확정) 주문을 고객사×일자로 집계, 계약판가로 정산금액 계산
// 반품(RETURNED) 처리된 건은 정산 수량/금액에서 제외됨 — computeReturnSummary로 별도 집계
export async function computeSettlementRows(fromDate: Date, toDate: Date, clientNameFilter?: string): Promise<SettlementDayRow[]> {
  const orders = await prisma.order.findMany({
    where: {
      collectedAt: { gte: fromDate, lte: toDate, not: null },
      confirmedSize: { not: null },
      progress: { not: "RETURNED" },
      ...(clientNameFilter ? { client: { name: { contains: clientNameFilter } } } : {}),
    },
    include: { client: true },
  });

  const priceRows = await prisma.sizePriceTable.findMany();
  const priceByClientSize = new Map<string, number>();
  for (const p of priceRows) priceByClientSize.set(`${p.clientId}__${p.sizeCode}`, p.basePrice);

  const groups = new Map<string, SettlementDayRow>();
  for (const o of orders) {
    const day = formatDate(o.collectedAt);
    const key = `${o.clientId}__${day}`;
    if (!groups.has(key)) {
      groups.set(key, { key, clientId: o.clientId, clientName: o.client.name, day, counts: Object.fromEntries(SIZES.map((s) => [s, 0])), amount: 0, orders: [] });
    }
    const g = groups.get(key)!;
    const size = o.confirmedSize!;
    const lineAmount = o.quantity * (priceByClientSize.get(`${o.clientId}__${size}`) ?? 0);
    g.counts[size] += o.quantity;
    g.amount += lineAmount;
    g.orders.push({ id: o.id, size, quantity: o.quantity, amount: lineAmount });
  }

  return [...groups.values()].sort((a, b) => (a.clientName === b.clientName ? a.day.localeCompare(b.day) : a.clientName.localeCompare(b.clientName)));
}

// computeSettlementRows(라이브 재계산) 중 이미 정산확정 스냅샷(ClientBilling.detailJson)에 포함된
// 주문은 스냅샷 값 그대로 고정해서 보여주고, 스냅샷에 없는 주문(확정 이후 같은 날짜에 새로
// 집화완료된 건 포함)은 계속 라이브 값으로 남아 보이도록 함 — "확정=고정" 약속을 지키면서도
// 확정 이후 추가로 집화완료된 주문이 화면에서 사라지지 않도록 하기 위함(운영자가 이후 그 몫만
// 다시 선택해서 정산확정할 수 있음). 정산관리 화면/정산서/엑셀다운로드가 모두 이 함수를 거침.
export async function computeEffectiveSettlementRows(
  fromDate: Date,
  toDate: Date,
  targetMonth: string,
  clientNameFilter?: string
): Promise<{ rows: SettlementDayRow[]; confirmedAt: Record<string, string> }> {
  const liveRows = await computeSettlementRows(fromDate, toDate, clientNameFilter);

  const billings = await prisma.clientBilling.findMany({
    where: {
      targetMonth,
      status: "APPROVED",
      ...(clientNameFilter ? { client: { name: { contains: clientNameFilter } } } : {}),
    },
    include: { client: true },
  });

  // 같은 고객사×일자를 여러 번 나눠 확정했을 수 있으므로(추가 집화분을 나중에 다시 확정) 합산해서
  // 하나의 "확정됨" 행으로 보여줌. confirmedOrderIds는 라이브 재계산에서 제외할 주문 id 전체.
  const confirmedOrderIds = new Set<string>();
  const frozenByKey = new Map<string, SettlementDayRow>();
  const confirmedAt: Record<string, string> = {};

  for (const b of billings) {
    if (!b.detailJson) continue; // 이 필드 추가 이전에 확정된 옛 레코드는 상세 스냅샷이 없으므로 라이브 값을 그대로 씀
    let parsed: FrozenDayEntry[];
    try {
      const raw = JSON.parse(b.detailJson);
      parsed = Array.isArray(raw) ? raw : [];
    } catch {
      continue; // 손상된 JSON은 무시하고 라이브 값으로 폴백
    }
    const iso = (b.settledAt ?? b.requestedAt).toISOString();
    for (const r of parsed) {
      const key = `${b.clientId}__${r.day}`;
      (r.orderIds ?? []).forEach((id) => confirmedOrderIds.add(id));
      const existing = frozenByKey.get(key);
      if (existing) {
        SIZES.forEach((s) => (existing.counts[s] = (existing.counts[s] ?? 0) + (r.counts[s] ?? 0)));
        existing.amount += r.amount;
      } else {
        frozenByKey.set(key, { key, clientId: b.clientId, clientName: b.client.name, day: r.day, counts: { ...r.counts }, amount: r.amount, orders: [] });
      }
      confirmedAt[key] = iso;
    }
  }

  // 라이브 데이터 중 이미 확정 스냅샷에 포함된 주문은 제외하고, 아직 확정되지 않은 주문(신규 또는
  // 부분 확정 이후 남은 몫)만 다시 집계해서 별도 행으로 보여줌. 같은 고객사×일자에 확정된 행이
  // 이미 있으면(부분 확정) key가 겹쳐 화면에서 행이 하나로 뭉개지므로 pending 쪽 key를 구분해줌.
  const pendingRows: SettlementDayRow[] = [];
  for (const r of liveRows) {
    const remaining = r.orders.filter((o) => !confirmedOrderIds.has(o.id));
    if (remaining.length === 0) continue;

    const counts: Record<string, number> = Object.fromEntries(SIZES.map((s) => [s, 0]));
    let amount = 0;
    for (const o of remaining) {
      counts[o.size] += o.quantity;
      amount += o.amount;
    }
    const key = frozenByKey.has(r.key) ? `${r.key}__pending` : r.key;
    pendingRows.push({ key, clientId: r.clientId, clientName: r.clientName, day: r.day, counts, amount, orders: remaining });
  }

  const rows = [...pendingRows, ...frozenByKey.values()].sort((a, b) =>
    a.clientName === b.clientName ? a.day.localeCompare(b.day) : a.clientName.localeCompare(b.clientName)
  );

  return { rows, confirmedAt };
}

// 지정 기간 내 반품(RETURNED) 처리된 건을 고객사별로 집계 — 정산 화면에 별도 참고용으로 표시
export async function computeReturnSummary(fromDate: Date, toDate: Date, clientNameFilter?: string): Promise<ReturnSummaryRow[]> {
  const orders = await prisma.order.findMany({
    where: {
      progress: "RETURNED",
      returnedAt: { gte: fromDate, lte: toDate },
      ...(clientNameFilter ? { client: { name: { contains: clientNameFilter } } } : {}),
    },
    include: { client: true },
  });

  const byClient = new Map<string, ReturnSummaryRow>();
  for (const o of orders) {
    if (!byClient.has(o.clientId)) byClient.set(o.clientId, { clientId: o.clientId, clientName: o.client.name, qty: 0 });
    byClient.get(o.clientId)!.qty += o.quantity;
  }
  return [...byClient.values()].sort((a, b) => a.clientName.localeCompare(b.clientName));
}

export type IssueOrderRow = {
  id: string;
  clientId: string;
  clientName: string;
  orderNo: string;
  orderDate: string;
  productName: string;
  recipientName: string;
  size: SizeCode;
  quantity: number;
  issueReason: string | null;
  suggestedAmount: number; // 계약판가 기준 참고금액(있으면) — 수기정산 등록 시 기본값으로 사용
};

// 이슈처리(ISSUE) 상태인 주문 — 집화완료되지 않아 일반 정산 집계에는 잡히지 않지만, 정산에
// 포함할지 운영자가 별도로 판단해야 하는 항목이므로 정산관리 화면에 참고용으로 노출함
export async function getIssueOrders(fromDate: Date, toDate: Date, clientNameFilter?: string): Promise<IssueOrderRow[]> {
  const orders = await prisma.order.findMany({
    where: {
      progress: "ISSUE",
      orderDate: { gte: fromDate, lte: toDate },
      ...(clientNameFilter ? { client: { name: { contains: clientNameFilter } } } : {}),
    },
    include: { client: true },
    orderBy: { orderDate: "asc" },
  });

  const priceRows = await prisma.sizePriceTable.findMany();
  const priceByClientSize = new Map<string, number>();
  for (const p of priceRows) priceByClientSize.set(`${p.clientId}__${p.sizeCode}`, p.basePrice);

  return orders.map((o) => {
    const size = o.confirmedSize ?? o.requestedSize;
    return {
      id: o.id,
      clientId: o.clientId,
      clientName: o.client.name,
      orderNo: o.orderNo,
      orderDate: formatDate(o.orderDate),
      productName: o.productName,
      recipientName: o.recipientName,
      size,
      quantity: o.quantity,
      issueReason: o.issueReason,
      suggestedAmount: o.quantity * (priceByClientSize.get(`${o.clientId}__${size}`) ?? 0),
    };
  });
}

export type ManualSettlementRow = {
  id: string;
  clientId: string;
  clientName: string;
  label: string;
  amount: number;
  reason: string;
  confirmed: boolean;
  createdAt: string;
};

// 시스템 주문으로 오가지 않은 수기정산 항목 — 미확정/확정 여부와 무관하게 항상 조회(확정된 것은
// 삭제할 수 없고 화면에 "확정됨"으로 계속 표시됨)
export async function getManualSettlementItems(targetMonth: string, clientNameFilter?: string): Promise<ManualSettlementRow[]> {
  const items = await prisma.manualSettlementItem.findMany({
    where: {
      targetMonth,
      ...(clientNameFilter ? { client: { name: { contains: clientNameFilter } } } : {}),
    },
    include: { client: true },
    orderBy: { createdAt: "asc" },
  });
  return items.map((i) => ({
    id: i.id,
    clientId: i.clientId,
    clientName: i.client.name,
    label: i.label,
    amount: i.amount,
    reason: i.reason,
    confirmed: !!i.billingId,
    createdAt: i.createdAt.toISOString(),
  }));
}
