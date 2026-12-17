"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireOperator } from "@/lib/guard";
import type { InvoiceRegisterMode, InvoiceRangeType } from "@prisma/client";

const PAGE = "/operator/invoice-ranges";

export async function addInvoiceRangeAction(formData: FormData) {
  await requireOperator();
  const courierId = String(formData.get("courierId"));
  const contractCode = String(formData.get("contractCode") ?? "").trim();
  const registerMode = String(formData.get("registerMode") ?? "DIRECT") as InvoiceRegisterMode;
  const rangeType = String(formData.get("rangeType")) as InvoiceRangeType;
  const startNo = String(formData.get("startNo") ?? "").trim().slice(0, 13);
  const endNo = String(formData.get("endNo") ?? "").trim().slice(0, 13);

  if (!courierId || !contractCode || !startNo || !endNo) return;

  await prisma.courierInvoiceRange.create({
    data: { courierId, contractCode, registerMode, rangeType, startNo, endNo },
  });
  revalidatePath(PAGE);
}

export async function deleteInvoiceRangeAction(formData: FormData) {
  await requireOperator();
  const id = String(formData.get("id"));
  await prisma.courierInvoiceRange.delete({ where: { id } });
  revalidatePath(PAGE);
}
