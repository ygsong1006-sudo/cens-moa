"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireOperator } from "@/lib/guard";
import { computeEffectiveSettlementRows, computeReturnSummary, SIZES } from "@/lib/settlement";

const PAGE = "/operator/settlements";

function fail(message: string): never {
  redirect(`${PAGE}?error=${encodeURIComponent(message)}`);
}

type FrozenDayEntry = { day: string; counts: Record<string, number>; amount: number; orderIds: string[] };

function mergeDayEntries(prev: FrozenDayEntry[], additions: FrozenDayEntry[]): FrozenDayEntry[] {
  const merged = prev.map((e) => ({ ...e, counts: { ...e.counts }, orderIds: [...e.orderIds] }));
  for (const add of additions) {
    const existing = merged.find((m) => m.day === add.day);
    if (existing) {
      SIZES.forEach((s) => (existing.counts[s] = (existing.counts[s] ?? 0) + (add.counts[s] ?? 0)));
      existing.amount += add.amount;
      existing.orderIds.push(...add.orderIds);
    } else {
      merged.push(add);
    }
  }
  return merged;
}

// 정산 확정 — 조회된 월의 고객사별로, 아직 확정되지 않은 몫(신규 집화분 + 미확정 수기정산 항목)만
// 골라 스냅샷으로 저장. 이미 확정된 몫은 그대로 두고 이번에 새로 생긴 몫만 더해가는 방식이라, 같은
// 달에 여러 번 나눠 확정해도 중복 집계되지 않음. 이후 원본 주문 데이터가 바뀌어도 확정된 시점의
// 수량/금액은 그대로 남아 사후 분쟁을 방지함.
export async function confirmSettlementAction(formData: FormData) {
  await requireOperator();
  const targetMonth = String(formData.get("month"));
  const clientIds = formData.getAll("clientIds").map(String);
  if (clientIds.length === 0) return;

  const fromDate = new Date(`${targetMonth}-01T00:00:00`);
  const toDate = new Date(fromDate);
  toDate.setMonth(toDate.getMonth() + 1);
  toDate.setDate(0);
  toDate.setHours(23, 59, 59, 999);

  const { rows } = await computeEffectiveSettlementRows(fromDate, toDate, targetMonth);
  const returns = await computeReturnSummary(fromDate, toDate);

  for (const clientId of clientIds) {
    // rows는 이미 확정된 몫을 제외한 값이므로, orders가 남아있는(=아직 확정 안 된) 행만 이번 확정 대상임
    const pendingRows = rows.filter((r) => r.clientId === clientId && r.orders.length > 0);
    const manualItems = await prisma.manualSettlementItem.findMany({ where: { clientId, targetMonth, billingId: null } });
    if (pendingRows.length === 0 && manualItems.length === 0) continue; // 새로 확정할 몫이 없음

    let addQtyNormal = 0;
    let addAmount = 0;
    for (const r of pendingRows) {
      SIZES.forEach((s) => (addQtyNormal += r.counts[s]));
      addAmount += r.amount;
    }
    const addAdjust = manualItems.reduce((sum, m) => sum + m.amount, 0);
    const qtyReturn = returns.find((r) => r.clientId === clientId)?.qty ?? 0;
    const newDayEntries: FrozenDayEntry[] = pendingRows.map((r) => ({ day: r.day, counts: r.counts, amount: r.amount, orderIds: r.orders.map((o) => o.id) }));

    const existing = await prisma.clientBilling.findFirst({ where: { clientId, targetMonth } });
    let billingId: string;
    if (existing) {
      let prevDetail: FrozenDayEntry[] = [];
      if (existing.detailJson) {
        try {
          const raw = JSON.parse(existing.detailJson);
          prevDetail = Array.isArray(raw) ? raw : [];
        } catch {
          prevDetail = [];
        }
      }
      const merged = mergeDayEntries(prevDetail, newDayEntries);
      const updated = await prisma.clientBilling.update({
        where: { id: existing.id },
        data: {
          qtyNormal: existing.qtyNormal + addQtyNormal,
          qtyReturn,
          amount: existing.amount + addAmount,
          adjustAmount: existing.adjustAmount + addAdjust,
          detailJson: JSON.stringify(merged),
          status: "APPROVED",
          settledAt: new Date(),
        },
      });
      billingId = updated.id;
    } else {
      const created = await prisma.clientBilling.create({
        data: {
          clientId,
          targetMonth,
          qtyNormal: addQtyNormal,
          qtyReturn,
          amount: addAmount,
          adjustAmount: addAdjust,
          detailJson: JSON.stringify(newDayEntries),
          status: "APPROVED",
          settledAt: new Date(),
        },
      });
      billingId = created.id;
    }
    if (manualItems.length > 0) {
      await prisma.manualSettlementItem.updateMany({ where: { id: { in: manualItems.map((m) => m.id) } }, data: { billingId } });
    }
  }
  revalidatePath(PAGE);
}

// 수기정산 항목 등록 — 시스템상 주문으로 오가지 않은 항목(협의된 조정금액, 이슈처리 건을 정산에
// 포함하기로 한 경우 등)을 운영자가 직접 등록. 다음 "정산확정" 때 해당 고객사의 조정금액에 합산됨.
export async function addManualSettlementItemAction(formData: FormData) {
  await requireOperator();
  const clientId = String(formData.get("clientId") ?? "");
  const targetMonth = String(formData.get("month") ?? "");
  const label = String(formData.get("label") ?? "").trim();
  const amountRaw = String(formData.get("amount") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim();
  const amount = Number(amountRaw);

  if (!clientId || !targetMonth) fail("고객사와 정산월을 확인해 주세요.");
  if (!label) fail("정산항목을 입력해 주세요.");
  if (!reason) fail("신청사유를 입력해 주세요.");
  if (!amountRaw || !Number.isFinite(amount) || amount === 0) fail("정산금액을 입력해 주세요.");

  await prisma.manualSettlementItem.create({ data: { clientId, targetMonth, label, amount, reason } });
  revalidatePath(PAGE);
}

// 아직 정산확정에 포함되지 않은(billingId가 없는) 수기정산 항목만 삭제 가능 — 이미 확정서에
// 포함된 항목은 확정 금액의 근거이므로 삭제하면 사후 분쟁의 소지가 있어 막아둠
export async function deleteManualSettlementItemAction(formData: FormData) {
  await requireOperator();
  const id = String(formData.get("id") ?? "");
  const item = await prisma.manualSettlementItem.findUnique({ where: { id } });
  if (!item) return;
  if (item.billingId) fail("이미 정산확정에 포함된 수기정산 항목은 삭제할 수 없습니다.");
  await prisma.manualSettlementItem.delete({ where: { id } });
  revalidatePath(PAGE);
}
