import { prisma } from "@/lib/prisma";

export function remainingQty(startNo: string, endNo: string, issuedCount: number): number {
  const total = Number(BigInt(endNo) - BigInt(startNo)) + 1;
  return Math.max(total - issuedCount, 0);
}

// 등록된 운송장 대역에서 다음 번호를 하나 발급(소진)한다. 사용 가능한 대역이 없으면 null 반환
// (그 경우 호출부는 기존 방식대로 임시 번호로 폴백한다).
export async function issueNextInvoiceNo(courierCode: string): Promise<string | null> {
  const courier = await prisma.courierProvider.findUnique({ where: { code: courierCode } });
  if (!courier) return null;

  const ranges = await prisma.courierInvoiceRange.findMany({
    where: { courierId: courier.id },
    orderBy: { createdAt: "asc" },
  });

  for (const range of ranges) {
    if (remainingQty(range.startNo, range.endNo, range.issuedCount) <= 0) continue;

    const next = range.currentNo ? (BigInt(range.currentNo) + BigInt(1)).toString() : range.startNo;
    if (BigInt(next) > BigInt(range.endNo)) continue;

    await prisma.courierInvoiceRange.update({
      where: { id: range.id },
      data: { currentNo: next, issuedCount: { increment: 1 } },
    });
    return next;
  }

  return null;
}
