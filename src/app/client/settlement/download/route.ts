import { prisma } from "@/lib/prisma";
import { requireClient } from "@/lib/guard";
import { xlsxResponse } from "@/lib/excel";
import { sizeLabel, formatDate } from "@/lib/labels";
import type { SizeCode } from "@prisma/client";

const SIZES: SizeCode[] = ["XS", "S", "M", "L1", "L2", "IRREGULAR"];

export async function GET(request: Request) {
  const session = await requireClient();
  const clientId = session.clientId!;
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const senderId = searchParams.get("senderId") || "";

  const fromDate = new Date((from ?? new Date().toISOString().slice(0, 10)) + "T00:00:00");
  const toDate = new Date((to ?? new Date().toISOString().slice(0, 10)) + "T23:59:59");

  const priceRows = await prisma.sizePriceTable.findMany({ where: { clientId } });
  const priceMap = Object.fromEntries(priceRows.map((r) => [r.sizeCode, r.basePrice])) as Record<string, number>;

  const orders = await prisma.order.findMany({
    where: {
      clientId,
      collectedAt: { gte: fromDate, lte: toDate, not: null },
      confirmedSize: { not: null },
      progress: { not: "RETURNED" },
      ...(senderId ? { senderId } : {}),
    },
  });

  const byDay = new Map<string, Record<string, number>>();
  for (const o of orders) {
    const day = o.collectedAt!.toISOString().slice(0, 10);
    if (!byDay.has(day)) byDay.set(day, Object.fromEntries(SIZES.map((s) => [s, 0])));
    byDay.get(day)![o.confirmedSize!] += 1;
  }
  const days = Array.from(byDay.keys()).sort();

  const rows = days.map((day) => {
    const counts = byDay.get(day)!;
    let amount = 0;
    const row: Record<string, unknown> = { 발송일자: formatDate(day) };
    SIZES.forEach((s) => {
      row[sizeLabel[s]] = counts[s];
      amount += counts[s] * (priceMap[s] ?? 0);
    });
    row["예상금액"] = amount;
    return row;
  });

  return xlsxResponse(rows, "정산예정금액", `정산예정금액_${from ?? ""}_${to ?? ""}.xlsx`);
}
