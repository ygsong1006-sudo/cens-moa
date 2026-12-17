import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export function remainingQty(startNo: string, endNo: string, issuedCount: number): number {
  const total = Number(BigInt(endNo) - BigInt(startNo)) + 1;
  return Math.max(total - issuedCount, 0);
}

// 발급할 운송장 번호가 없을 때(택배사 미등록, 대역 미등록, 대역 소진) 던지는 오류.
// 예전에는 이때 `CJ{시각}` 같은 임시 번호로 출력했지만, 실제 택배사에 없는 번호가 박스에 붙어
// 나가는 사고를 막기 위해 출력을 멈추고 화면에 이 메시지를 보여준다.
export class InvoiceNoUnavailableError extends Error {
  constructor(message = "발급할 수 있는 운송장 번호가 없습니다. 운영자 화면의 운송장 대역에 남은 수량을 확인해 주세요.") {
    super(message);
    this.name = "InvoiceNoUnavailableError";
  }
}

// 박스 수만큼 운송장 번호를 등록된 대역에서 발급(소진)한다.
//
// - 동시에 여러 명이 출력해도 같은 번호가 두 번 나가지 않도록, 택배사별 PostgreSQL 트랜잭션
//   잠금(pg_advisory_xact_lock)을 잡은 상태에서 대역을 읽고 갱신한다. 잠금은 트랜잭션이 끝나면 풀린다.
// - 필요한 개수를 한 트랜잭션에서 모두 발급하므로, 남은 수량이 모자라면 번호를 하나도 쓰지 않고
//   InvoiceNoUnavailableError를 던진다(일부만 발급되어 번호가 비는 일이 없음).
export async function issueInvoiceNos(courierCode: string, count: number): Promise<string[]> {
  if (count <= 0) return [];

  return prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"invoice-range:" + courierCode}))`;
      return issueWithinLock(tx, courierCode, count);
    },
    { maxWait: 10_000, timeout: 15_000 }
  );
}

// 번호 하나만 필요할 때. 사용 가능한 대역이 없으면 null.
export async function issueNextInvoiceNo(courierCode: string): Promise<string | null> {
  try {
    const [no] = await issueInvoiceNos(courierCode, 1);
    return no ?? null;
  } catch (e) {
    if (e instanceof InvoiceNoUnavailableError) return null;
    throw e;
  }
}

async function issueWithinLock(tx: Prisma.TransactionClient, courierCode: string, count: number): Promise<string[]> {
  const courier = await tx.courierProvider.findUnique({ where: { code: courierCode } });
  if (!courier) throw new InvoiceNoUnavailableError(`택배사(${courierCode})가 등록되어 있지 않습니다.`);

  const ranges = await tx.courierInvoiceRange.findMany({
    where: { courierId: courier.id },
    orderBy: { createdAt: "asc" },
  });

  // 대역별로 실제로 남은 번호 수(currentNo 다음 번호 ~ endNo, 그리고 issuedCount 기준 잔여 중 작은 값)
  const available = ranges.map((r) => {
    const next = r.currentNo ? BigInt(r.currentNo) + BigInt(1) : BigInt(r.startNo);
    const byNo = BigInt(r.endNo) >= next ? Number(BigInt(r.endNo) - next) + 1 : 0;
    return { range: r, next, qty: Math.min(byNo, remainingQty(r.startNo, r.endNo, r.issuedCount)) };
  });
  const total = available.reduce((sum, a) => sum + a.qty, 0);
  if (total < count) {
    throw new InvoiceNoUnavailableError(
      total === 0
        ? undefined
        : `운송장 번호가 부족합니다(필요 ${count}개, 남은 수량 ${total}개). 운영자 화면의 운송장 대역을 확인해 주세요.`
    );
  }

  const nos: string[] = [];
  for (const a of available) {
    if (nos.length >= count) break;
    if (a.qty <= 0) continue;
    const take = Math.min(a.qty, count - nos.length);
    for (let i = 0; i < take; i++) nos.push((a.next + BigInt(i)).toString());
    await tx.courierInvoiceRange.update({
      where: { id: a.range.id },
      data: { currentNo: nos[nos.length - 1], issuedCount: { increment: take } },
    });
  }
  return nos;
}
