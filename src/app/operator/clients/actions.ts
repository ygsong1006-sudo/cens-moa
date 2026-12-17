"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireOperator } from "@/lib/guard";
import { createSession } from "@/lib/auth";
import { saveUploadedFile } from "@/lib/upload";
import { normalizePhone } from "@/lib/phone";
import type { SizeCode } from "@prisma/client";

const PAGE = "/operator/clients";
const SIZE_KEYS: SizeCode[] = ["XS", "S", "M", "L1", "L2", "IRREGULAR"];

export async function createClientAction(formData: FormData) {
  await requireOperator();
  const code = String(formData.get("code") ?? "").trim().toUpperCase().slice(0, 2);
  await prisma.clientCompany.create({
    data: {
      code,
      name: String(formData.get("name") ?? "").trim(),
      businessNo: String(formData.get("businessNo") ?? "").trim() || null,
      contactName: String(formData.get("contactName") ?? "").trim() || null,
      contactPhone: normalizePhone(String(formData.get("contactPhone") ?? "")),
    },
  });
  revalidatePath(PAGE);
}

export async function updateClientAction(formData: FormData) {
  await requireOperator();
  const clientId = String(formData.get("clientId"));

  await prisma.clientCompany.update({
    where: { id: clientId },
    data: {
      name: String(formData.get("name") ?? "").trim(),
      businessNo: String(formData.get("businessNo") ?? "").trim() || null,
      contactName: String(formData.get("contactName") ?? "").trim() || null,
      contactPhone: normalizePhone(String(formData.get("contactPhone") ?? "")),
      contactEmail: String(formData.get("contactEmail") ?? "").trim() || null,
      note: String(formData.get("note") ?? "").trim() || null,
    },
  });

  for (const size of SIZE_KEYS) {
    const price = Number(formData.get(`price_${size}`) ?? 0);
    await prisma.sizePriceTable.upsert({
      where: { clientId_sizeCode: { clientId, sizeCode: size } },
      update: { basePrice: price },
      create: { clientId, sizeCode: size, basePrice: price },
    });
  }

  revalidatePath(PAGE);
}

export async function toggleActiveAction(formData: FormData) {
  await requireOperator();
  const clientId = String(formData.get("clientId"));
  const client = await prisma.clientCompany.findUniqueOrThrow({ where: { id: clientId } });
  await prisma.clientCompany.update({ where: { id: clientId }, data: { active: !client.active } });
  revalidatePath(PAGE);
}

function fail(message: string): never {
  redirect(`${PAGE}?error=${encodeURIComponent(message)}`);
}

export async function uploadAttachmentAction(formData: FormData) {
  await requireOperator();
  const clientId = String(formData.get("clientId"));
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) {
    fail("업로드할 파일을 선택해 주세요.");
  }

  const result = await saveUploadedFile(file!, `clients/${clientId}`);
  if (!result.ok) {
    fail(result.error);
  }

  await prisma.clientCompany.update({ where: { id: clientId }, data: { attachmentUrl: result.url, attachmentName: result.name } });
  revalidatePath(PAGE);
}

export async function addPickupLocationAction(formData: FormData) {
  await requireOperator();
  const clientId = String(formData.get("clientId"));
  const count = await prisma.pickupLocation.count({ where: { clientId } });

  await prisma.pickupLocation.create({
    data: {
      clientId,
      name: String(formData.get("name") ?? "").trim() || `집화지${count + 1}`,
      address: String(formData.get("address") ?? "").trim(),
      zipcode: String(formData.get("zipcode") ?? "").trim() || null,
      phone: normalizePhone(String(formData.get("phone") ?? "")),
      manager: String(formData.get("manager") ?? "").trim() || null,
      timeNote: String(formData.get("timeNote") ?? "").trim() || null,
      isDefault: count === 0,
    },
  });
  revalidatePath(PAGE);
}

export async function updatePickupLocationAction(formData: FormData) {
  await requireOperator();
  const locationId = String(formData.get("locationId"));

  await prisma.pickupLocation.update({
    where: { id: locationId },
    data: {
      name: String(formData.get("name") ?? "").trim(),
      address: String(formData.get("address") ?? "").trim(),
      zipcode: String(formData.get("zipcode") ?? "").trim() || null,
      phone: normalizePhone(String(formData.get("phone") ?? "")),
      manager: String(formData.get("manager") ?? "").trim() || null,
      timeNote: String(formData.get("timeNote") ?? "").trim() || null,
    },
  });
  revalidatePath(PAGE);
}

export async function deletePickupLocationAction(formData: FormData) {
  await requireOperator();
  const locationId = String(formData.get("locationId"));

  const location = await prisma.pickupLocation.findUnique({ where: { id: locationId } });
  if (!location) return;
  if (location.isDefault) {
    fail("기본 집화지는 삭제할 수 없습니다. 다른 집화지를 기본으로 지정한 뒤 삭제해 주세요.");
  }
  const inUse = await prisma.sender.count({ where: { pickupLocationId: locationId } });
  if (inUse > 0) {
    fail("해당 집화지를 사용 중인 발송인이 있어 삭제할 수 없습니다.");
  }

  await prisma.pickupLocation.delete({ where: { id: locationId } });
  revalidatePath(PAGE);
}

export async function setDefaultPickupLocationAction(formData: FormData) {
  await requireOperator();
  const locationId = String(formData.get("locationId"));
  const location = await prisma.pickupLocation.findUniqueOrThrow({ where: { id: locationId } });

  await prisma.$transaction([
    prisma.pickupLocation.updateMany({ where: { clientId: location.clientId }, data: { isDefault: false } }),
    prisma.pickupLocation.update({ where: { id: locationId }, data: { isDefault: true } }),
  ]);
  revalidatePath(PAGE);
}

// 운영사가 특정 고객사의 고객용 웹 화면을 그대로 열람 (지원/디버깅 목적)
// role은 SUPER_ADMIN이 아니라 CLIENT로 발급함 — 세 앱이 각자 다른 쿠키 슬롯을 쓰므로, 이 토큰이
// 혹시라도 다른 슬롯(OPERATOR/DRIVER)에 옮겨 심어져도 role 불일치로 통과되지 않도록 하기 위함.
// 열람 이력은 ClientViewLog에 남겨 나중에 누가 언제 어떤 고객사를 봤는지 추적 가능.
export async function viewAsClientAction(formData: FormData) {
  const session = await requireOperator();
  const clientId = String(formData.get("clientId"));
  const client = await prisma.clientCompany.findUniqueOrThrow({ where: { id: clientId } });

  await prisma.clientViewLog.create({ data: { operatorId: session.userId, clientId: client.id } });

  await createSession(
    {
      userId: session.userId,
      role: "CLIENT",
      clientId: client.id,
      name: `${session.name}(관리자 열람)`,
      mustChangePassword: false,
      impersonatedByOperatorId: session.userId,
    },
    "CLIENT"
  );

  redirect("/client/orders/new");
}
