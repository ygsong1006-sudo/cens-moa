import { prisma } from "@/lib/prisma";
import { requireClient } from "@/lib/guard";
import { xlsxResponse } from "@/lib/excel";
import { sizeLabel, progressLabel, formatDateTime, formatDate } from "@/lib/labels";

export async function GET(request: Request) {
  const session = await requireClient();
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const fromDate = from ? new Date(from + "T00:00:00") : new Date(new Date().setHours(0, 0, 0, 0));
  const toDate = to ? new Date(to + "T23:59:59") : new Date(new Date().setHours(23, 59, 59, 999));

  const orders = await prisma.order.findMany({
    where: { clientId: session.clientId!, orderDate: { gte: fromDate, lte: toDate } },
    orderBy: { createdAt: "desc" },
  });

  const rows = orders.map((o) => ({
    주문일자: formatDate(o.orderDate),
    주문번호: o.orderNo,
    받으시는분: o.recipientName,
    바코드번호: o.barcodeNo ?? "",
    송장번호: o.invoiceNo ?? "",
    신청사이즈: sizeLabel[o.requestedSize],
    확정사이즈: o.confirmedSize ? sizeLabel[o.confirmedSize] : "",
    진행현황: progressLabel[o.progress],
    배송완료일시: formatDateTime(o.deliveredAt),
    배송이슈사유: o.issueReason ?? "",
  }));

  return xlsxResponse(rows, "주문현황", `주문현황_${from ?? ""}_${to ?? ""}.xlsx`);
}
