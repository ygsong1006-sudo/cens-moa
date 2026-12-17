import { notFound } from "next/navigation";
import { requireClient } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { InvoiceLabel } from "@/components/InvoiceLabel";

export default async function ClientOrderInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ labelIds?: string }>;
}) {
  const session = await requireClient();
  const { labelIds } = await searchParams;
  const idList = (labelIds ?? "").split(",").filter(Boolean);
  if (idList.length === 0) notFound();

  const orderLabels = await prisma.orderLabel.findMany({
    where: { id: { in: idList }, invoiceNo: { not: null }, order: { clientId: session.clientId!, printType: "DIRECT" } },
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

  return <InvoiceLabel invoices={invoices} backHref="/client/orders/new" backLabel="주문등록으로 돌아가기" />;
}
