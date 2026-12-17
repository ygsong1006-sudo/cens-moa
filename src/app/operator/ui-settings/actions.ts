"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireOperator } from "@/lib/guard";
import type { Role } from "@prisma/client";

const PAGE = "/operator/ui-settings";

// 메뉴 화면 하나(고객사/운영자/수거기사) 전체를 한 번에 저장 — 화면에 그려진 모든 행의 현재
// 상태(표시여부/순서/이름)를 그대로 덮어씀. 기본값으로 되돌리려면 이름칸을 비우고 순서를
// 원래 숫자로 맞추면 됨(완전 삭제 기능은 두지 않음 — 다시 설정 화면에서 바꾸면 그만이라 단순화함).
export async function saveNavOverridesAction(formData: FormData) {
  await requireOperator();
  const role = String(formData.get("role")) as Role;
  const itemKeys = formData.getAll("itemKey").map(String);

  for (const key of itemKeys) {
    const visible = formData.get(`visible__${key}`) === "1";
    const orderRaw = String(formData.get(`order__${key}`) ?? "").trim();
    const order = orderRaw === "" ? null : Number(orderRaw);
    const labelRaw = String(formData.get(`label__${key}`) ?? "").trim();
    const label = labelRaw || null;

    await prisma.navItemOverride.upsert({
      where: { role_itemKey: { role, itemKey: key } },
      update: { visible, order, label },
      create: { role, itemKey: key, visible, order, label },
    });
  }
  revalidatePath(PAGE);
  revalidatePath("/", "layout");
}

export async function saveFeatureFlagsAction(formData: FormData) {
  await requireOperator();
  const keys = formData.getAll("featureKey").map(String);

  for (const key of keys) {
    const enabled = formData.get(`enabled__${key}`) === "1";
    await prisma.featureFlag.upsert({
      where: { key },
      update: { enabled },
      create: { key, enabled },
    });
  }
  revalidatePath(PAGE);
  revalidatePath("/", "layout");
}
