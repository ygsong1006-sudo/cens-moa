"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireClient } from "@/lib/guard";
import { normalizePhone } from "@/lib/phone";
import type { PrintType } from "@prisma/client";

const MAX_SENDERS = 50;
const PAGE = "/client/info/senders";

function fail(message: string): never {
  redirect(`${PAGE}?error=${encodeURIComponent(message)}`);
}

export async function addSenderAction(formData: FormData) {
  const session = await requireClient();
  const clientId = session.clientId!;

  const count = await prisma.sender.count({ where: { clientId } });
  if (count >= MAX_SENDERS) {
    fail("발송인은 최대 50개까지 등록 가능합니다.");
  }

  const pickupLocationId = String(formData.get("pickupLocationId") ?? "").trim() || null;

  await prisma.sender.create({
    data: {
      clientId,
      name: String(formData.get("name") ?? "").trim(),
      address: String(formData.get("address") ?? "").trim(),
      zipcode: String(formData.get("zipcode") ?? "").trim() || null,
      phone: normalizePhone(String(formData.get("phone") ?? "")),
      pickupLocationId,
      defaultPrintType: (String(formData.get("defaultPrintType") ?? "ENTRUST") as PrintType),
    },
  });

  revalidatePath(PAGE);
}

export async function updateSenderAction(formData: FormData) {
  const session = await requireClient();
  const senderId = String(formData.get("senderId"));
  const pickupLocationId = String(formData.get("pickupLocationId") ?? "").trim() || null;

  await prisma.sender.update({
    where: { id: senderId, clientId: session.clientId! },
    data: {
      name: String(formData.get("name") ?? "").trim(),
      address: String(formData.get("address") ?? "").trim(),
      zipcode: String(formData.get("zipcode") ?? "").trim() || null,
      phone: normalizePhone(String(formData.get("phone") ?? "")),
      pickupLocationId,
      defaultPrintType: (String(formData.get("defaultPrintType") ?? "ENTRUST") as PrintType),
    },
  });

  revalidatePath(PAGE);
}

export async function deleteSenderAction(formData: FormData) {
  const session = await requireClient();
  const senderId = String(formData.get("senderId"));

  const sender = await prisma.sender.findUnique({ where: { id: senderId, clientId: session.clientId! } });
  if (!sender) return;
  if (sender.isDefault) {
    fail("기본 발송인은 삭제할 수 없습니다.");
  }

  const inUse = await prisma.order.count({ where: { senderId } });
  if (inUse > 0) {
    fail("해당 발송인으로 등록된 주문이 있어 삭제할 수 없습니다.");
  }

  await prisma.sender.delete({ where: { id: senderId } });
  revalidatePath(PAGE);
}
