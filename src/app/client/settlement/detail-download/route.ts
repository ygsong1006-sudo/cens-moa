import { prisma } from "@/lib/prisma";
import { requireClient } from "@/lib/guard";
import { xlsxResponse } from "@/lib/excel";
import { sizeLabel, formatDate } from "@/lib/labels";

export async function GET(request: Request) {
  const session = await requireClient();
  const clientId = session.clientId!;
  const { searchParams } = new URL(request.url);
  const day = searchParams.get("day"); // YYYY-MM-DD
  if (!day) {
    return new Response("day 파라미터가 필요합니다.", { status: 400 });
  }

  const dayStart = new Date(day + "T00:00:00");
  const dayEnd = new Date(day + "T23:59:59");

  const [priceRows, orders] = await Promise.all([
    prisma.sizePriceTable.findMany({ where: { clientId } }),
    prisma.order.findMany({
      where: {
        clientId,
        collectedAt: { gte: dayStart, lte: dayEnd },
        confirmedSize: { not: null },
        progress: { not: "RETURNED" },
      },
    }),
  ]);
  const priceMap = Object.fromEntries(priceRows.map((r) => [r.sizeCode, r.basePrice])) as Record<string, number>;

  const rows = orders.map((o) => ({
    주문일자: formatDate(day),
    주문번호: o.orderNo,
    송장번호: o.invoiceNo ?? o.barcodeNo ?? "",
    발송인: o.senderNameSnapshot,
    수신인: o.recipientName,
    사이즈: sizeLabel[o.confirmedSize!] ?? o.confirmedSize,
    정산금액: priceMap[o.confirmedSize!] ?? 0,
  }));

  return xlsxResponse(rows, "정산상세", `정산상세_${day}.xlsx`);
}
