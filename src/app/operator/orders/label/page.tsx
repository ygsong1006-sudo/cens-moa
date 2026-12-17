import { notFound } from "next/navigation";
import { requireOperator } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { InvoiceLabel } from "@/components/InvoiceLabel";

export default async function OperatorOrderLabelPage({
  searchParams,
}: {
  searchParams: Promise<{ labelIds?: string }>;
}) {
  await requireOperator();
  const { labelIds } = await searchParams;
  const idList = (labelIds ?? "").split(",").filter(Boolean);
  if (idList.length === 0) notFound();

  // 운영사는 위탁출력 여부와 무관하게 항상 실제 CJ 운송장번호로 출력함
  const orderLabels = await prisma.orderLabel.findMany({
    where: { id: { in: idList }, invoiceNo: { not: null } },
    include: { order: true },
  });

  const byId = new Map(orderLabels.map((l) => [l.id, l]));
  const sorted = idList.map((id) => byId.get(id)).filter((l): l is (typeof orderLabels)[number] => !!l);
  if (sorted.length === 0) notFound();

  const invoices = sorted.map((l) => ({
    orderNo: l.order.quantity > 1 ? `${l.order.orderNo}-${l.boxIndex}/${l.order.quantity}` : l.order.orderNo,
    invoiceNo: l.invoiceNo!,
    recipientName: l.order.recipientName,
    recipientAddr: l.order.recipientAddr,
    recipientPhone: l.order.recipientPhone,
    deliveryMessage: l.order.deliveryMessage,
    senderName: l.order.senderNameSnapshot,
    size: l.order.confirmedSize ?? l.order.requestedSize,
    boxLabel: `${l.boxIndex}/${l.order.quantity}`,
  }));

  return <InvoiceLabel invoices={invoices} backHref="/operator/orders" backLabel="주문처리로 돌아가기" />;
}
