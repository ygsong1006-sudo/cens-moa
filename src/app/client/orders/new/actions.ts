"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireClient } from "@/lib/guard";
import { createOrderWithUniqueNo, SIZE_KO_TO_CODE, PRINT_TYPE_KO_TO_CODE } from "@/lib/orderNo";
import { issueInvoiceNos, InvoiceNoUnavailableError } from "@/lib/invoiceRange";
import * as XLSX from "xlsx";
import type { SizeCode, PrintType } from "@prisma/client";

const PAGE = "/client/orders/new";

function fail(message: string): never {
  redirect(`${PAGE}?error=${encodeURIComponent(message)}`);
}

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export async function createOrderAction(formData: FormData) {
  const session = await requireClient();
  const client = await prisma.clientCompany.findUniqueOrThrow({ where: { id: session.clientId! } });

  const orderDateStr = String(formData.get("orderDate") ?? "");
  const orderDate = orderDateStr ? new Date(orderDateStr + "T00:00:00") : startOfToday();
  if (orderDate < startOfToday()) {
    fail("과거 날짜로는 주문을 등록할 수 없습니다.");
  }

  const senderId = String(formData.get("senderId") ?? "") || null;
  let senderName = String(formData.get("senderNameSnapshot") ?? "").trim();
  if (senderId) {
    const sender = await prisma.sender.findUnique({ where: { id: senderId } });
    if (sender) senderName = sender.name;
  }
  if (!senderName) senderName = client.name;

  await createOrderWithUniqueNo(
    {
      clientId: client.id,
      orderDate,
      senderId,
      senderNameSnapshot: senderName,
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
    client.code,
    client.id,
    orderDate
  );

  revalidatePath(PAGE);
  // 성공 후 새 쿼리값으로 이동 — 주소찾기 등 컨트롤드 입력값(useState 기반)을 다음 등록을 위해 완전히 초기화하기 위함
  // (React가 서버 액션 성공 시 자동으로 리셋해주는 건 name 속성이 있는 비제어(uncontrolled) 필드뿐, 주소 컴포넌트처럼
  // useState로 값을 들고 있는 컨트롤드 필드는 별도로 리셋해줘야 함 — page.tsx에서 이 값을 key로 사용)
  redirect(`${PAGE}?created=${Date.now()}`);
}

// 수량(quantity)만큼 박스가 실제로 존재하므로 박스마다 별도 번호(OrderLabel)를 매겨 발급함.
// 이미 발급된 뒤(재출력)에는 번호를 새로 뽑지 않고 기존 라벨들을 그대로 재사용함.
async function printOne(orderId: string, clientId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId, clientId },
    include: { labels: { orderBy: { boxIndex: "asc" } } },
  });
  if (!order) return null;

  if (order.labels.length > 0) {
    await prisma.orderLabel.updateMany({ where: { orderId: order.id }, data: { printedAt: new Date() } });
    await prisma.order.update({ where: { id: order.id }, data: { printStatus: "PRINTED", printedAt: new Date() } });
    return order;
  }

  // 이 스키마 변경 이전에 이미 출력된 주문(라벨 테이블 도입 전)은 Order.invoiceNo/barcodeNo에
  // 번호가 남아있음 — 번호를 새로 발급하지 않고 그 값을 1번 박스로 그대로 옮겨(백필) 재사용함
  if (order.printStatus === "PRINTED" && (order.invoiceNo || order.barcodeNo)) {
    const legacyLabel = await prisma.orderLabel.create({
      data: { orderId: order.id, boxIndex: 1, invoiceNo: order.invoiceNo, barcodeNo: order.barcodeNo, courierId: order.courierId, printedAt: new Date() },
    });
    await prisma.order.update({ where: { id: order.id }, data: { printedAt: new Date() } });
    return { ...order, labels: [legacyLabel] };
  }

  const cj = await prisma.courierProvider.findUnique({ where: { code: "CJ" } });
  // 직접출력은 박스 수만큼 운송장 번호를 먼저 모두 확보한다. 모자라면 InvoiceNoUnavailableError로
  // 출력을 멈춘다(예전처럼 임시 번호를 찍지 않음).
  const invoiceNos = order.printType === "DIRECT" ? await issueInvoiceNos("CJ", order.quantity) : [];
  const stamp = Date.now().toString().slice(-8);
  const now = new Date();
  // 라벨 생성과 주문 갱신을 한 트랜잭션으로 묶어, 중간에 실패해도 일부 박스만 라벨이 생기지 않게 함
  const labels = await prisma.$transaction(async (tx) => {
    const created = [];
    for (let boxIndex = 1; boxIndex <= order.quantity; boxIndex++) {
      created.push(
        await tx.orderLabel.create({
          data:
            order.printType === "DIRECT"
              ? { orderId: order.id, boxIndex, invoiceNo: invoiceNos[boxIndex - 1], courierId: cj?.id, printedAt: now }
              : { orderId: order.id, boxIndex, barcodeNo: `BC-${stamp}-${boxIndex}`, courierId: cj?.id, printedAt: now },
        })
      );
    }
    await tx.order.update({
      where: { id: order.id },
      data: { printStatus: "PRINTED", printedAt: now, invoiceNo: created[0]?.invoiceNo, barcodeNo: created[0]?.barcodeNo, courierId: cj?.id },
    });
    return created;
  });
  return { ...order, labels };
}

// 운송장 번호가 없어서 출력할 수 없으면 화면 상단에 오류로 안내함
async function printOneOrFail(orderId: string, clientId: string) {
  try {
    return await printOne(orderId, clientId);
  } catch (e) {
    if (e instanceof InvoiceNoUnavailableError) {
      revalidatePath(PAGE);
      fail(e.message);
    }
    throw e;
  }
}

export async function printOneAction(formData: FormData) {
  const session = await requireClient();
  const orderId = String(formData.get("orderId"));
  const order = await printOneOrFail(orderId, session.clientId!);
  revalidatePath("/client/orders/new");
  if (!order || order.labels.length === 0) return;
  const labelIds = order.labels.map((l) => l.id).join(",");
  if (order.printType === "ENTRUST") {
    redirect(`/client/orders/label?labelIds=${labelIds}`);
  } else {
    redirect(`/client/orders/invoice?labelIds=${labelIds}`);
  }
}

// 수량이 2 이상인 주문을 재출력할 때, 박스 전체가 아니라 분실/오염된 박스 하나(운송장·바코드
// 번호로 지정)만 다시 뽑고 싶을 때 사용 — 새 번호를 발급하지 않고 이미 있는 라벨을 그대로 다시 인쇄함
export async function reprintSpecificLabelAction(formData: FormData) {
  const session = await requireClient();
  const orderId = String(formData.get("orderId"));
  const code = String(formData.get("code") ?? "").trim();
  if (!code) fail("재출력할 운송장번호 또는 바코드번호를 입력해 주세요.");

  const order = await prisma.order.findUnique({ where: { id: orderId, clientId: session.clientId! } });
  if (!order) fail("주문을 찾을 수 없습니다.");

  const label = await prisma.orderLabel.findFirst({ where: { orderId, OR: [{ invoiceNo: code }, { barcodeNo: code }] } });
  if (!label) fail("해당 번호의 박스를 찾을 수 없습니다.");

  await prisma.orderLabel.update({ where: { id: label.id }, data: { printedAt: new Date() } });
  if (order!.printType === "ENTRUST") {
    redirect(`/client/orders/label?labelIds=${label.id}`);
  } else {
    redirect(`/client/orders/invoice?labelIds=${label.id}`);
  }
}

// 위탁출력(바코드 라벨지)과 직접출력(CJ 운송장 양식)은 물리적으로 다른 용지/레이아웃이라
// 한 번의 인쇄로 같이 뽑을 수 없음 — 선택된 주문들의 출력형태가 섞여 있으면 인쇄 자체를 막고 안내함
export async function printBulkAction(formData: FormData) {
  const session = await requireClient();
  const orderIds = formData.getAll("orderIds").map(String);
  if (orderIds.length === 0) {
    redirect(`${PAGE}`);
  }

  const targetOrders = await prisma.order.findMany({ where: { id: { in: orderIds }, clientId: session.clientId! } });
  const printTypes = new Set(targetOrders.map((o) => o.printType));
  if (printTypes.size > 1) {
    fail("직접출력과 선택출력은 개별적으로 출력해 주시기 바랍니다.");
  }

  const entrustLabelIds: string[] = [];
  const directLabelIds: string[] = [];
  for (const id of orderIds) {
    const order = await printOneOrFail(id, session.clientId!);
    if (!order || order.labels.length === 0) continue;
    if (order.printType === "ENTRUST") entrustLabelIds.push(...order.labels.map((l) => l.id));
    else directLabelIds.push(...order.labels.map((l) => l.id));
  }
  revalidatePath("/client/orders/new");
  if (entrustLabelIds.length > 0) {
    redirect(`/client/orders/label?labelIds=${entrustLabelIds.join(",")}`);
  }
  if (directLabelIds.length > 0) {
    redirect(`/client/orders/invoice?labelIds=${directLabelIds.join(",")}`);
  }
}

export async function uploadExcelAction(formData: FormData) {
  const session = await requireClient();
  const client = await prisma.clientCompany.findUniqueOrThrow({ where: { id: session.clientId! } });
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) {
    fail("업로드할 엑셀 파일을 선택해 주세요.");
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const wb = XLSX.read(buf, { type: "buffer" });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows: Record<string, string>[] = XLSX.utils.sheet_to_json(ws, { defval: "" });

  const senders = await prisma.sender.findMany({ where: { clientId: client.id } });
  const defaultSender = senders.find((s) => s.isDefault) ?? senders[0];
  const today = startOfToday();

  for (const row of rows) {
    const senderNameInput = String(row["보내는분"] ?? "").trim();
    const matchedSender = senders.find((s) => s.name === senderNameInput);
    const sizeKo = String(row["사이즈"] ?? "소형").trim();
    const printTypeKo = String(row["출력형태"] ?? "위탁출력").trim();

    await createOrderWithUniqueNo(
      {
        clientId: client.id,
        orderDate: today,
        senderId: matchedSender?.id ?? defaultSender?.id ?? null,
        senderNameSnapshot: matchedSender?.name ?? defaultSender?.name ?? client.name,
        productName: String(row["품명"] ?? "").trim(),
        quantity: Number(row["수량"] ?? 1) || 1,
        recipientName: String(row["받는분성명또는기업명"] ?? row["받는분"] ?? "").trim(),
        recipientAddr: String(row["받는분주소"] ?? "").trim(),
        recipientZipcode: String(row["우편번호"] ?? "").trim() || null,
        recipientPhone: String(row["받는분전화번호"] ?? "").trim(),
        deliveryMessage: String(row["배송메시지"] ?? "").trim() || null,
        requestedSize: (SIZE_KO_TO_CODE[sizeKo] ?? "S") as SizeCode,
        printType: (PRINT_TYPE_KO_TO_CODE[printTypeKo] ?? "ENTRUST") as PrintType,
      },
      client.code,
      client.id,
      today
    );
  }

  revalidatePath(PAGE);
  redirect(`${PAGE}?created=${Date.now()}&uploaded=${rows.length}`);
}
