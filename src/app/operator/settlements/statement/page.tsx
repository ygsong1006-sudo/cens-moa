import { notFound } from "next/navigation";
import { requireOperator } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { computeEffectiveSettlementRows, getManualSettlementItems, SIZES } from "@/lib/settlement";
import { SettlementStatementView, type StatementData } from "@/components/SettlementStatementView";

export default async function SettlementStatementPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; clientIds?: string | string[] }>;
}) {
  await requireOperator();
  const { month, clientIds } = await searchParams;
  if (!month) notFound();

  const idList = Array.isArray(clientIds) ? clientIds : clientIds ? [clientIds] : [];
  if (idList.length === 0) notFound();

  const fromDate = new Date(`${month}-01T00:00:00`);
  const toDate = new Date(fromDate);
  toDate.setMonth(toDate.getMonth() + 1);
  toDate.setDate(0);
  toDate.setHours(23, 59, 59, 999);

  const [{ rows }, manualItems] = await Promise.all([
    computeEffectiveSettlementRows(fromDate, toDate, month),
    getManualSettlementItems(month),
  ]);
  const clients = await prisma.clientCompany.findMany({
    where: { id: { in: idList } },
    include: { pickupLocations: { where: { isDefault: true }, take: 1 } },
  });
  const clientMap = new Map(clients.map((c) => [c.id, c]));

  const statements: StatementData[] = idList
    .map((id) => clientMap.get(id))
    .filter((c): c is NonNullable<typeof c> => !!c)
    .map((c) => {
      const clientRows = rows.filter((r) => r.clientId === c.id);
      const clientManualItems = manualItems.filter((m) => m.clientId === c.id);
      const totalBySize: Record<string, number> = Object.fromEntries(SIZES.map((s) => [s, 0]));
      let grandTotal = 0;
      for (const r of clientRows) {
        SIZES.forEach((s) => (totalBySize[s] += r.counts[s]));
        grandTotal += r.amount;
      }
      for (const m of clientManualItems) grandTotal += m.amount;
      return {
        clientId: c.id,
        clientName: c.name,
        businessNo: c.businessNo,
        address: c.pickupLocations[0]?.address ?? null,
        contactName: c.contactName,
        contactPhone: c.contactPhone,
        rows: clientRows.map((r) => ({ day: r.day, counts: r.counts, amount: r.amount })),
        totalBySize,
        manualItems: clientManualItems.map((m) => ({ label: m.label, amount: m.amount, reason: m.reason })),
        grandTotal,
      };
    });

  if (statements.length === 0) notFound();

  return <SettlementStatementView month={month} statements={statements} />;
}
