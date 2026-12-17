"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireOperator } from "@/lib/guard";
import { normalizePhone } from "@/lib/phone";

export async function assignClientAction(formData: FormData) {
  await requireOperator();
  const driverId = String(formData.get("driverId"));
  const clientId = String(formData.get("clientId"));
  if (!clientId) return;
  await prisma.driverClientAssignment.upsert({
    where: { driverId_clientId: { driverId, clientId } },
    update: {},
    create: { driverId, clientId },
  });
  revalidatePath(`/operator/drivers/${driverId}`);
  revalidatePath("/operator/drivers");
}

export async function unassignClientAction(formData: FormData) {
  await requireOperator();
  const driverId = String(formData.get("driverId"));
  const clientId = String(formData.get("clientId"));
  await prisma.driverClientAssignment.deleteMany({ where: { driverId, clientId } });
  revalidatePath(`/operator/drivers/${driverId}`);
  revalidatePath("/operator/drivers");
}

export async function deactivateDriverAction(formData: FormData) {
  await requireOperator();
  const driverId = String(formData.get("driverId"));
  await prisma.$transaction([
    prisma.driverClientAssignment.deleteMany({ where: { driverId } }),
    prisma.user.update({ where: { id: driverId }, data: { status: "REJECTED" } }),
  ]);
  revalidatePath("/operator/drivers");
}

export async function activateDriverAction(formData: FormData) {
  await requireOperator();
  const driverId = String(formData.get("driverId"));
  await prisma.user.update({ where: { id: driverId }, data: { status: "ACTIVE" } });
  revalidatePath("/operator/drivers");
}

// 전화번호/차량번호는 모든 기준값의 근거이므로 기사 본인은 변경할 수 없고, 운영자에게 문의 후
// 이 화면에서만 수정할 수 있도록 안내하고 있음 — 그 실제 처리 창구
export async function updateDriverInfoAction(formData: FormData) {
  await requireOperator();
  const driverId = String(formData.get("driverId"));
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  const vehicleNo = String(formData.get("vehicleNo") ?? "").trim() || null;
  const email = String(formData.get("email") ?? "").trim() || null;
  await prisma.user.update({ where: { id: driverId, role: "DRIVER" }, data: { phone, vehicleNo, email } });
  revalidatePath("/operator/drivers");
  revalidatePath(`/operator/drivers/${driverId}`);
}
