"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireClient } from "@/lib/guard";
import { CUSTOMER_EDITABLE_PROGRESS } from "@/lib/labels";
import type { SizeCode, PrintType } from "@prisma/client";

function failTo(target: string, message: string): never {
  redirect(`${target}?error=${encodeURIComponent(message)}`);
}

async function ownedEditableOrder(orderId: string, clientId: string, failTarget: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId, clientId } });
  if (!order) failTo(failTarget, "주문을 찾을 수 없습니다.");
  if (order.progress !== CUSTOMER_EDITABLE_PROGRESS) {
    failTo(failTarget, "집화가 확정된 주문은 더 이상 수정/삭제할 수 없습니다.");
  }
  return order;
}

export async function updateOrderEditAction(formData: FormData) {
  const session = await requireClient();
  const orderId = String(formData.get("orderId"));
  await ownedEditableOrder(orderId, session.clientId!, `/client/orders/edit/${orderId}`);

  const senderId = String(formData.get("senderId") ?? "") || null;
  let senderName = "";
  if (senderId) {
    const sender = await prisma.sender.findUnique({ where: { id: senderId } });
    senderName = sender?.name ?? "";
  }

  await prisma.order.update({
    where: { id: orderId },
    data: {
      senderId,
      senderNameSnapshot: senderName || undefined,
      productName: String(formData.get("productName") ?? "").trim(),
      quantity: Number(formData.get("quantity") ?? 1),
      recipientName: String(formData.get("recipientName") ?? "").trim(),
      recipientAddr: String(formData.get("recipientAddr") ?? "").trim(),
      recipientZipcode: String(formData.get("recipientZipcode") ?? "").trim() || null,
      recipientPhone: String(formData.get("recipientPhone") ?? "").trim(),
      deliveryMessage: String(formData.get("deliveryMessage") ?? "").trim() || null,
      requestedSize: String(formData.get("requestedSize") ?? "S") as SizeCode,
      printType: String(formData.get("printType") ?? "ENTRUST") as PrintType,
    },
  });

  revalidatePath("/client/orders/new");
  redirect("/client/orders/new");
}

export async function deleteOrderAction(formData: FormData) {
  const session = await requireClient();
  const orderId = String(formData.get("orderId"));
  await ownedEditableOrder(orderId, session.clientId!, "/client/orders/new");

  await prisma.order.delete({ where: { id: orderId } });
  revalidatePath("/client/orders/new");
}
