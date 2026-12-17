"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireOperator } from "@/lib/guard";
import { issueInvoiceNos, InvoiceNoUnavailableError } from "@/lib/invoiceRange";
import type { SizeCode } from "@prisma/client";

const PAGE = "/operator/orders";

function fail(message: string): never {
  redirect(`${PAGE}?error=${encodeURIComponent(message)}`);
}

// 선택확정/전체확정 — 체크된(집화지시 포함) 주문접수(REGISTERED) 건을 집화지시(COLLECTING)로 전환
export async function confirmDispatchAction(formData: FormData) {
  await requireOperator();
  const mode = String(formData.get("mode")); // "selected" | "all"
  const scopeIds = mode === "all" ? formData.getAll("allIds").map(String) : formData.getAll("selectedIds").map(String);
  const dispatchIds = new Set(formData.getAll("dispatchIds").map(String));

  for (const id of scopeIds) {
    if (!dispatchIds.has(id)) continue;
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order || order.progress !== "REGISTERED") continue;
    const sizeRaw = String(formData.get(`size_${id}`) ?? "") as SizeCode | "";
    await prisma.order.update({
      where: { id },
      data: { progress: "COLLECTING", confirmedSize: sizeRaw || order.requestedSize },
    });
  }
  revalidatePath(PAGE);
}

// 송장스캔 매칭 확인된 건들을 집화완료(COLLECTED) 처리
export async function scanCollectAction(formData: FormData) {
  await requireOperator();
  const orderIds = formData.getAll("orderIds").map(String);
  if (orderIds.length > 0) {
    await prisma.order.updateMany({
      where: { id: { in: orderIds } },
      data: { progress: "COLLECTED", collectedAt: new Date() },
    });
  }
  revalidatePath(PAGE);
}

export async function registerIssueAction(formData: FormData) {
  await requireOperator();
  const orderId = String(formData.get("orderId"));
  const issueReason = String(formData.get("issueReason") ?? "").trim().slice(0, 16);
  await prisma.order.update({
    where: { id: orderId },
    data: { progress: "ISSUE", issueReason: issueReason || "사유 미입력" },
  });
  revalidatePath(PAGE);
}

export async function clearIssueAction(formData: FormData) {
  await requireOperator();
  const orderId = String(formData.get("orderId"));
  await prisma.order.update({ where: { id: orderId }, data: { progress: "REGISTERED", issueReason: null } });
  revalidatePath(PAGE);
}

// 집화완료 이후 단계(배송중/배송완료) 수동 처리 + 반품 등록
export async function advanceShippingAction(formData: FormData) {
  await requireOperator();
  const orderId = String(formData.get("orderId"));
  const target = String(formData.get("target"));
  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });

  if (target === "RETURNED") {
    const returnReason = String(formData.get("returnReason") ?? "").trim().slice(0, 16);
    await prisma.order.update({
      where: { id: orderId },
      data: { progress: "RETURNED", returnReason: returnReason || "사유 미입력", returnedAt: new Date() },
    });
  } else if (target === "IN_TRANSIT") {
    await prisma.order.update({
      where: { id: orderId },
      data: { progress: "IN_TRANSIT", inTransitAt: order.inTransitAt ?? new Date() },
    });
  } else if (target === "DELIVERED") {
    await prisma.order.update({
      where: { id: orderId },
      data: { progress: "DELIVERED", deliveredAt: order.deliveredAt ?? new Date() },
    });
  }
  revalidatePath(PAGE);
}

export async function clearReturnAction(formData: FormData) {
  await requireOperator();
  const orderId = String(formData.get("orderId"));
  await prisma.order.update({ where: { id: orderId }, data: { progress: "COLLECTED", returnReason: null, returnedAt: null } });
  revalidatePath(PAGE);
}

// 운영사는 위탁출력 여부(printType)와 무관하게 항상 CJ대한통운 실제 운송장번호를 발급받아 출력함.
// 바코드는 고객사가 운영사에 넘기기 전 박스를 스스로 식별하기 위한 임시 표시일 뿐이고(고객사
// 로그인 시에만 지원), 실제 배송은 항상 정식 운송장으로 나가야 하므로 운영사 출력은 이 규칙을 따름.
// 수량(quantity)만큼 박스가 있으므로 박스마다 별도 운송장번호(OrderLabel)를 발급함.
async function printOne(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { labels: { orderBy: { boxIndex: "asc" } } },
  });
  if (!order) return null;

  const cj = await prisma.courierProvider.findUnique({ where: { code: "CJ" } });
  const now = new Date();

  if (order.labels.length > 0) {
    // 이미 발급된 운송장 번호는 그대로 재사용 — 재출력 시 번호가 바뀌면 안 됨.
    // 고객사가 위탁출력으로 바코드 라벨만 만든 주문은 라벨에 운송장 번호가 없음 → 이때 운송장
    // 번호를 발급해 같은 라벨(박스)에 붙임. 바코드 번호는 그대로 두어 기사 바코드 스캔도 계속 동작함.
    const missing = order.labels.filter((l) => !l.invoiceNo);
    const invoiceNos = await issueInvoiceNos("CJ", missing.length);
    const labels = await prisma.$transaction(async (tx) => {
      for (let i = 0; i < missing.length; i++) {
        await tx.orderLabel.update({
          where: { id: missing[i].id },
          data: { invoiceNo: invoiceNos[i], courierId: missing[i].courierId ?? cj?.id },
        });
      }
      await tx.orderLabel.updateMany({ where: { orderId: order.id }, data: { printedAt: now } });
      const updated = await tx.orderLabel.findMany({ where: { orderId: order.id }, orderBy: { boxIndex: "asc" } });
      await tx.order.update({
        where: { id: order.id },
        data: {
          printStatus: "PRINTED",
          printedAt: now,
          invoiceNo: order.invoiceNo ?? updated[0]?.invoiceNo,
          courierId: order.courierId ?? cj?.id,
        },
      });
      return updated;
    });
    return { ...order, labels };
  }

  // 이 스키마 변경 이전에 이미 출력된 주문(라벨 테이블 도입 전)은 Order.invoiceNo에 번호가
  // 남아있음 — 새로 발급하지 않고 그 값을 1번 박스로 그대로 옮겨(백필) 재사용함
  if (order.printStatus === "PRINTED" && order.invoiceNo) {
    const legacyLabel = await prisma.orderLabel.create({
      data: { orderId: order.id, boxIndex: 1, invoiceNo: order.invoiceNo, courierId: order.courierId, printedAt: now },
    });
    await prisma.order.update({ where: { id: order.id }, data: { printedAt: now } });
    return { ...order, labels: [legacyLabel] };
  }

  // 박스 수만큼 운송장 번호를 먼저 모두 확보. 모자라면 InvoiceNoUnavailableError로 출력을 멈춤
  // (예전처럼 임시 번호 `CJ{시각}`을 찍지 않음)
  const invoiceNos = await issueInvoiceNos("CJ", order.quantity);
  const labels = await prisma.$transaction(async (tx) => {
    const created = [];
    for (let boxIndex = 1; boxIndex <= order.quantity; boxIndex++) {
      created.push(
        await tx.orderLabel.create({
          data: { orderId: order.id, boxIndex, invoiceNo: invoiceNos[boxIndex - 1], courierId: cj?.id, printedAt: now },
        })
      );
    }
    await tx.order.update({
      where: { id: order.id },
      data: { printStatus: "PRINTED", printedAt: now, invoiceNo: created[0]?.invoiceNo, courierId: cj?.id },
    });
    return created;
  });
  return { ...order, labels };
}

// 운송장 번호가 없어서 출력할 수 없으면 주문처리 화면 상단에 오류로 안내함
async function printOneOrFail(orderId: string) {
  try {
    return await printOne(orderId);
  } catch (e) {
    if (e instanceof InvoiceNoUnavailableError) {
      revalidatePath(PAGE);
      fail(e.message);
    }
    throw e;
  }
}

export async function printOrderAction(formData: FormData) {
  await requireOperator();
  const orderId = String(formData.get("orderId"));
  const order = await printOneOrFail(orderId);
  revalidatePath(PAGE);
  if (order && order.labels.length > 0) {
    redirect(`/operator/orders/label?labelIds=${order.labels.map((l) => l.id).join(",")}`);
  }
}

export async function printBulkOrderAction(formData: FormData) {
  await requireOperator();
  const orderIds = formData.getAll("orderIds").map(String);
  const labelIds: string[] = [];
  for (const id of orderIds) {
    const order = await printOneOrFail(id);
    if (order) labelIds.push(...order.labels.map((l) => l.id));
  }
  revalidatePath(PAGE);
  if (labelIds.length > 0) {
    redirect(`/operator/orders/label?labelIds=${labelIds.join(",")}`);
  }
}

// 수량이 2 이상인 주문에서 박스 하나(운송장번호로 지정)만 다시 뽑고 싶을 때 — 새 번호를
// 발급하지 않고 기존 라벨을 그대로 다시 인쇄함
export async function reprintSpecificLabelAction(formData: FormData) {
  await requireOperator();
  const orderId = String(formData.get("orderId"));
  const code = String(formData.get("code") ?? "").trim();
  if (!code) fail("재출력할 운송장번호를 입력해 주세요.");

  const label = await prisma.orderLabel.findFirst({ where: { orderId, invoiceNo: code } });
  if (!label) fail("해당 번호의 박스를 찾을 수 없습니다.");

  await prisma.orderLabel.update({ where: { id: label.id }, data: { printedAt: new Date() } });
  redirect(`/operator/orders/label?labelIds=${label.id}`);
}
