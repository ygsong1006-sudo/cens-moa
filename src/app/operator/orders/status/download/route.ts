import { prisma } from "@/lib/prisma";
import { requireOperator } from "@/lib/guard";
import { xlsxResponse } from "@/lib/excel";
import { sizeLabel, formatDate } from "@/lib/labels";
import type { SizeCode } from "@prisma/client";

const SIZES: SizeCode[] = ["XS", "S", "M", "L1", "L2", "IRREGULAR"];

export async function GET(request: Request) {
  await requireOperator();
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const client = searchParams.get("client");
  const orderNo = searchParams.get("orderNo");

  const fromDate = from ? new Date(from + "T00:00:00") : new Date(new Date().setHours(0, 0, 0, 0));
  const toDate = to ? new Date(to + "T23:59:59") : new Date(new Date().setHours(23, 59, 59, 999));

  const orders = await prisma.order.findMany({
    where: {
      orderDate: { gte: fromDate, lte: toDate },
      ...(client ? { client: { name: { contains: client } } } : {}),
      ...(orderNo ? { orderNo: { contains: orderNo } } : {}),
    },
    include: { client: true },
  });

  const groups = new Map<string, { clientName: string; day: string; counts: Record<string, number> }>();
  for (const o of orders) {
    const day = formatDate(o.orderDate);
    const key = `${o.clientId}__${day}`;
    if (!groups.has(key)) groups.set(key, { clientName: o.client.name, day, counts: Object.fromEntries(SIZES.map((s) => [s, 0])) });
    groups.get(key)!.counts[o.requestedSize] += o.quantity;
  }

  const rows = [...groups.values()]
    .sort((a, b) => (a.day === b.day ? a.clientName.localeCompare(b.clientName) : a.day.localeCompare(b.day)))
    .map((g) => ({
      고객명: g.clientName,
      주문일자: g.day,
      ...Object.fromEntries(SIZES.map((s) => [sizeLabel[s], g.counts[s]])),
    }));

  return xlsxResponse(rows, "주문현황", `주문현황_${from ?? ""}_${to ?? ""}.xlsx`);
}
