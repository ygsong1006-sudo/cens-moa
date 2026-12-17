import { notFound } from "next/navigation";
import { requireDriver } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { DriverShell } from "@/components/DriverShell";
import { PickupScanScreen } from "@/components/PickupScanScreen";
import { completePickupAction } from "./actions";

export default async function DriverPickupPage({ params }: { params: Promise<{ locationId: string }> }) {
  const session = await requireDriver();
  const { locationId } = await params;

  // locationId가 실제 집화지 id면 그 집화지 기준으로, 아니면(발송인/집화지가 없는 옛 주문 등) 고객사id로 간주해 폴백
  const location = await prisma.pickupLocation.findUnique({ where: { id: locationId } });
  const clientId = location?.clientId ?? locationId;

  const client = await prisma.clientCompany.findUnique({ where: { id: clientId }, include: { driverAssignments: true } });
  if (!client) notFound();
  const hasAnyAssignment = client.driverAssignments.length > 0;
  const isAssignedToMe = client.driverAssignments.some((a) => a.driverId === session.userId);
  if (session.role !== "SUPER_ADMIN" && hasAnyAssignment && !isAssignedToMe) {
    notFound(); // 다른 기사에게(만) 배정된 고객사
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const orders = await prisma.order.findMany({
    where: {
      clientId,
      progress: "COLLECTING",
      orderDate: { gte: today, lt: tomorrow },
      ...(location ? { sender: { pickupLocationId: location.id } } : {}),
    },
    orderBy: { orderNo: "asc" },
    include: { labels: { orderBy: { boxIndex: "asc" } } },
  });

  // 수량이 2 이상이면 박스마다 코드가 다르므로 주문 하나당 여러 스캔 행으로 펼쳐서 보여줌
  const items = orders.flatMap((o) =>
    o.labels.length > 0
      ? o.labels.map((l) => ({
          id: l.id,
          orderId: o.id,
          orderNo: o.orderNo,
          boxLabel: o.quantity > 1 ? `${l.boxIndex}/${o.quantity}` : undefined,
          size: o.requestedSize,
          barcodeNo: l.barcodeNo,
          invoiceNo: l.invoiceNo,
        }))
      : [{ id: o.id, orderId: o.id, orderNo: o.orderNo, boxLabel: undefined, size: o.requestedSize, barcodeNo: o.barcodeNo, invoiceNo: o.invoiceNo }]
  );

  return (
    <DriverShell userName={session.name} currentPath="/driver/route">
      <PickupScanScreen clientName={location ? `${client.name}-${location.name}` : client.name} items={items} completeAction={completePickupAction} />
    </DriverShell>
  );
}
