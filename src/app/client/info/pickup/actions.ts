"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireClient } from "@/lib/guard";
import { saveUploadedFile } from "@/lib/upload";
import { normalizePhone } from "@/lib/phone";

const PAGE = "/client/info/pickup";

function fail(message: string): never {
  redirect(`${PAGE}?error=${encodeURIComponent(message)}`);
}

export async function uploadClientAttachmentAction(formData: FormData) {
  const session = await requireClient();
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) {
    fail("업로드할 파일을 선택해 주세요.");
  }

  const result = await saveUploadedFile(file!, `clients/${session.clientId}`);
  if (!result.ok) {
    fail(result.error);
  }

  await prisma.clientCompany.update({ where: { id: session.clientId! }, data: { attachmentUrl: result.url, attachmentName: result.name } });
  revalidatePath(PAGE);
}

export async function addPickupLocationAction(formData: FormData) {
  const session = await requireClient();
  const clientId = session.clientId!;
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
      isDefault: count === 0, // 최초 등록되는 집화지는 자동으로 기본 집화지가 됨
    },
  });
  revalidatePath(PAGE);
}

export async function updatePickupLocationAction(formData: FormData) {
  const session = await requireClient();
  const locationId = String(formData.get("locationId"));

  await prisma.pickupLocation.update({
    where: { id: locationId, clientId: session.clientId! },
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
  const session = await requireClient();
  const locationId = String(formData.get("locationId"));

  const location = await prisma.pickupLocation.findUnique({ where: { id: locationId, clientId: session.clientId! } });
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
  const session = await requireClient();
  const locationId = String(formData.get("locationId"));
  const clientId = session.clientId!;

  await prisma.$transaction([
    prisma.pickupLocation.updateMany({ where: { clientId }, data: { isDefault: false } }),
    prisma.pickupLocation.update({ where: { id: locationId, clientId }, data: { isDefault: true } }),
  ]);
  revalidatePath(PAGE);
}
