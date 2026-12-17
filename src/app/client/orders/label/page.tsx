import { notFound } from "next/navigation";
import { requireClient } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { LabelSheet } from "@/components/LabelSheet";

export default async function ClientOrderLabelPage({
  searchParams,
}: {
  searchParams: Promise<{ labelIds?: string }>;
}) {
  const session = await requireClient();
  const { labelIds } = await searchParams;
  const idList = (labelIds ?? "").split(",").filter(Boolean);
  if (idList.length === 0) notFound();

  const orderLabels = await prisma.orderLabel.findMany({
    where: { id: { in: idList }, barcodeNo: { not: null }, order: { clientId: session.clientId!, printType: "ENTRUST" } },
    include: { order: true },
  });

  // labelIds 순서 보존
  const byId = new Map(orderLabels.map((l) => [l.id, l]));
  const sorted = idList.map((id) => byId.get(id)).filter((l): l is (typeof orderLabels)[number] => !!l);

  if (sorted.length === 0) notFound();

  const labels = sorted.map((l) => ({
    orderNo: l.order.quantity > 1 ? `${l.order.orderNo}-${l.boxIndex}/${l.order.quantity}` : l.order.orderNo,
    code: l.barcodeNo!,
    recipientName: l.order.recipientName,
    senderName: l.order.senderNameSnapshot,
    size: l.order.confirmedSize ?? l.order.requestedSize,
  }));

  return (
    <LabelSheet
      labels={labels}
      backHref="/client/orders/new"
      backLabel="주문등록으로 돌아가기"
      noticeText="폼텍 LS-3100 바코드 라벨(A4, 65칸, 38.1×21.2mm) 규격으로 인쇄를 준비했습니다."
    />
  );
}
