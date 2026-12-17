"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireDriver } from "@/lib/guard";

export async function completePickupAction(formData: FormData) {
  const session = await requireDriver();
  const orderIds = formData.getAll("orderIds").map(String);

  if (orderIds.length > 0) {
    const result = await prisma.order.updateMany({
      where: { id: { in: orderIds }, progress: "COLLECTING" },
      data: { progress: "COLLECTED", collectedAt: new Date(), collectedByDriverId: session.userId },
    });
    // 다대다 배정 등으로 다른 기사가 이 물량을 먼저 처리했으면 매칭되는 행이 0건이라 조용히
    // 아무 일도 안 일어남 — 기사 입장에서 "내가 처리한 게 맞나" 헷갈리지 않도록 안내함
    if (result.count === 0) {
      redirect("/driver?notice=alreadydone");
    }
  }

  redirect("/driver");
}
