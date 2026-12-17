import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function generateOrderNo(clientCode: string, clientId: string, orderDate: Date) {
  const day2 = String(orderDate.getDate()).padStart(2, "0");
  const prefix = `${clientCode}${day2}`;

  const count = await prisma.order.count({
    where: { clientId, orderNo: { startsWith: prefix } },
  });
  const seq = String(count + 1).padStart(4, "0");
  return `${prefix}${seq}`;
}

// 두 요청이 거의 동시에 들어오면 같은 orderNo를 생성해 유니크 제약 위반이 날 수 있음(count 기반 채번의 태생적 한계).
// SQLite에는 여러 프로세스가 안전하게 공유할 수 있는 시퀀스가 없으므로, 충돌 시 번호를 다시 채번해 재시도하는 방식으로 방어.
export async function createOrderWithUniqueNo(
  data: Omit<Prisma.OrderUncheckedCreateInput, "orderNo">,
  clientCode: string,
  clientId: string,
  orderDate: Date,
  maxRetries = 5
) {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const orderNo = await generateOrderNo(clientCode, clientId, orderDate);
    try {
      return await prisma.order.create({ data: { ...data, orderNo } });
    } catch (e) {
      const isUniqueConflict = e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
      if (!isUniqueConflict || attempt === maxRetries - 1) throw e;
      // 충돌 — 잠깐 대기 후 다음 시도에서 새 번호로 재채번
      await new Promise((r) => setTimeout(r, 20 + Math.random() * 30));
    }
  }
  throw new Error("주문번호 채번에 실패했습니다.");
}

export const SIZE_KO_TO_CODE: Record<string, string> = {
  극소형: "XS",
  소형: "S",
  중형: "M",
  대1형: "L1",
  대2형: "L2",
  이형: "IRREGULAR",
};

export const PRINT_TYPE_KO_TO_CODE: Record<string, string> = {
  직접출력: "DIRECT",
  위탁출력: "ENTRUST",
};
