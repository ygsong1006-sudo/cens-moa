"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireOperator } from "@/lib/guard";
import type { InvoiceRegisterMode, InvoiceRangeType } from "@prisma/client";

const PAGE = "/operator/invoice-ranges";

function fail(message: string): never {
  redirect(`${PAGE}?error=${encodeURIComponent(message)}`);
}

export async function addInvoiceRangeAction(formData: FormData) {
  await requireOperator();
  const courierId = String(formData.get("courierId"));
  const contractCode = String(formData.get("contractCode") ?? "").trim();
  const registerMode = String(formData.get("registerMode") ?? "DIRECT") as InvoiceRegisterMode;
  const rangeType = String(formData.get("rangeType")) as InvoiceRangeType;
  const startNo = String(formData.get("startNo") ?? "").trim().slice(0, 13);
  const endNo = String(formData.get("endNo") ?? "").trim().slice(0, 13);

  if (!courierId || !contractCode || !startNo || !endNo) return;

  if (!/^\d+$/.test(startNo) || !/^\d+$/.test(endNo)) fail("시작번호와 끝번호는 숫자만 입력해 주세요.");
  const start = BigInt(startNo);
  const end = BigInt(endNo);
  if (start > end) fail("시작번호가 끝번호보다 클 수 없습니다.");

  // 같은 택배사의 기존 대역과 한 번호라도 겹치면 같은 운송장 번호가 두 번 발급될 수 있으므로 등록을 막음
  // (두 대역 [s1,e1], [s2,e2]는 s1 <= e2 이고 s2 <= e1 이면 겹침)
  const existing = await prisma.courierInvoiceRange.findMany({ where: { courierId } });
  const overlap = existing.find((r) => BigInt(r.startNo) <= end && start <= BigInt(r.endNo));
  if (overlap) {
    fail(`이미 등록된 대역(${overlap.startNo} ~ ${overlap.endNo}, 계약코드 ${overlap.contractCode})과 번호가 겹칩니다.`);
  }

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
