import { requireClient } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { clientNav } from "@/lib/nav";
import { sizeLabel, printTypeLabel, printStatusLabel, todayStr } from "@/lib/labels";
import { PrintButton } from "@/components/PrintButton";
import { AddressSearchField } from "@/components/AddressSearchField";
import { SenderSelectField } from "@/components/SenderSelectField";
import { DeliveryMessageField } from "@/components/DeliveryMessageField";
import { ProgressBadge } from "@/components/ProgressBadge";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { AlertBanner } from "@/components/AlertBanner";
import { getFeatureFlags } from "@/lib/featureFlags";
import { createOrderAction, printOneAction, printBulkAction, uploadExcelAction, reprintSpecificLabelAction } from "./actions";
import { deleteOrderAction } from "../edit/[id]/actions";

export default async function ClientOrderNewPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; created?: string; uploaded?: string }>;
}) {
  const session = await requireClient();
  const clientId = session.clientId!;
  const { error, created, uploaded } = await searchParams;

  const [senderRows, locations, orders, flags] = await Promise.all([
    prisma.sender.findMany({ where: { clientId }, orderBy: { isDefault: "desc" } }),
    prisma.pickupLocation.findMany({ where: { clientId }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] }),
    prisma.order.findMany({
      where: { clientId, orderDate: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
      orderBy: { createdAt: "desc" },
    }),
    getFeatureFlags(["client.orders.new.excelUpload", "client.orders.new.bulkPrint"]),
  ]);

  // 발송인이 하나도 없으면(예: 옛날 방식으로 만들어진 회사) 주문등록 화면 자체가 막히므로,
  // 최소 1명은 로그인 고객사 본인으로 자동 등록해둠
  let senders = senderRows;
  if (senders.length === 0) {
    const company = await prisma.clientCompany.findUniqueOrThrow({ where: { id: clientId } });
    const defaultLocation = locations.find((l) => l.isDefault) ?? locations[0];
    const created = await prisma.sender.create({
      data: {
        clientId,
        name: company.name,
        address: defaultLocation?.address ?? "주소 미등록",
        zipcode: defaultLocation?.zipcode,
        phone: company.contactPhone,
        isDefault: true,
        pickupLocationId: defaultLocation?.id,
      },
    });
    senders = [created];
  }

  return (
    <AppShell role="고객사" orgName={session.orgName} userName={session.name} navItems={clientNav} currentPath="/client/orders/new">
      <PageHeader title="주문등록" breadcrumb="주문관리 > 주문등록" />
      <div className="p-8 space-y-6">
        <AlertBanner message={error} />
        {created && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-xl px-4 py-3">
            {uploaded ? `엑셀 업로드로 ${uploaded}건의 주문이 등록되었습니다.` : "주문이 등록되었습니다."}
          </div>
        )}
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium text-slate-700">신규 주문 등록</p>
            {flags["client.orders.new.excelUpload"] && (
              <div className="flex items-center gap-2">
                <form action={uploadExcelAction} className="flex items-center gap-1">
                  <input type="file" name="file" accept=".xlsx,.xls" required className="text-xs" />
                  <button type="submit" className="text-xs bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-2 py-1">
                    엑셀업로드
                  </button>
                </form>
                <a href="/client/orders/new/template" className="text-xs text-brand-navy hover:underline">
                  엑셀양식 다운로드
                </a>
              </div>
            )}
          </div>

          <form key={created ?? "initial"} action={createOrderAction} className="space-y-3">
            <div className="grid grid-cols-5 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">주문일자</label>
                <input type="date" name="orderDate" defaultValue={todayStr()} min={todayStr()} required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <SenderSelectField senders={senders} />
              <div>
                <label className="block text-xs text-slate-500 mb-1">품명</label>
                <input name="productName" required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">수량</label>
                <input name="quantity" type="number" min={1} defaultValue={1} required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-5 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">받으시는분 성명/기업명</label>
                <input name="recipientName" required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <AddressSearchField
                addressName="recipientAddr"
                zipcodeName="recipientZipcode"
                required
                searchOnly
                addressWrapperClassName="col-span-2"
              />
              <div>
                <label className="block text-xs text-slate-500 mb-1">전화번호</label>
                <input name="recipientPhone" required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <DeliveryMessageField />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">사이즈</label>
                <select name="requestedSize" required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  {Object.entries(sizeLabel).map(([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button type="submit" className="bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-6 py-2 text-sm font-medium transition">
              등록
            </button>
          </form>
        </div>

        <form id="bulk-print-form" action={printBulkAction} />
        <form id="print-all-form" action={printBulkAction}>
          {orders.map((o) => (
            <input key={o.id} type="hidden" name="orderIds" value={o.id} />
          ))}
        </form>
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
            <p className="text-sm font-medium text-slate-700">금일 등록 주문 ({orders.length}건)</p>
            {flags["client.orders.new.bulkPrint"] && (
              <div className="flex items-center gap-2">
                <button type="submit" form="bulk-print-form" className="text-xs bg-white border border-brand-navy text-brand-navy hover:bg-brand-navy/5 rounded-lg px-3 py-1.5">
                  선택출력
                </button>
                <button type="submit" form="print-all-form" className="text-xs bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-3 py-1.5">
                  전체출력
                </button>
              </div>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs">
                <tr>
                  <th className="px-3 py-2 text-left">선택</th>
                  <th className="px-3 py-2 text-left">주문번호</th>
                  <th className="px-3 py-2 text-left">보내는분</th>
                  <th className="px-3 py-2 text-left">받으시는분</th>
                  <th className="px-3 py-2 text-left">품명/수량</th>
                  <th className="px-3 py-2 text-left">사이즈</th>
                  <th className="px-3 py-2 text-left">출력형태</th>
                  <th className="px-3 py-2 text-left">출력상태</th>
                  <th className="px-3 py-2 text-left">진행현황</th>
                  <th className="px-3 py-2 text-left">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-3 py-2">
                      <input type="checkbox" name="orderIds" value={o.id} form="bulk-print-form" />
                    </td>
                    <td className="px-3 py-2 font-mono">{o.orderNo}</td>
                    <td className="px-3 py-2">{o.senderNameSnapshot}</td>
                    <td className="px-3 py-2">{o.recipientName}</td>
                    <td className="px-3 py-2">
                      {o.productName} / {o.quantity}
                    </td>
                    <td className="px-3 py-2">{sizeLabel[o.requestedSize]}</td>
                    <td className="px-3 py-2">{printTypeLabel[o.printType]}</td>
                    <td className="px-3 py-2">
                      <form action={printOneAction} className="flex items-center gap-1.5">
                        <input type="hidden" name="orderId" value={o.id} />
                        <span className="text-xs text-slate-400">{printStatusLabel[o.printStatus]}</span>
                        <PrintButton printed={o.printStatus === "PRINTED"} />
                      </form>
                      {o.quantity > 1 && o.printStatus === "PRINTED" && (
                        <form action={reprintSpecificLabelAction} className="flex items-center gap-1 mt-1">
                          <input type="hidden" name="orderId" value={o.id} />
                          <input name="code" placeholder="운송장/바코드 번호" className="w-28 rounded border border-slate-300 px-1 py-0.5 text-[11px]" />
                          <button type="submit" className="text-[11px] text-brand-navy hover:underline whitespace-nowrap">
                            지정 재출력
                          </button>
                        </form>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <ProgressBadge progress={o.progress} issueReason={o.issueReason} returnReason={o.returnReason} deliveredAt={o.deliveredAt} />
                    </td>
                    <td className="px-3 py-2">
                      {o.progress === "REGISTERED" ? (
                        <div className="flex items-center gap-2">
                          <a href={`/client/orders/edit/${o.id}`} className="text-xs text-brand-navy hover:underline">
                            수정
                          </a>
                          <form action={deleteOrderAction} className="contents">
                            <input type="hidden" name="orderId" value={o.id} />
                            <ConfirmSubmitButton
                              confirmMessage="이 주문을 삭제하시겠습니까?"
                              className="text-xs text-brand-red hover:underline"
                            >
                              삭제
                            </ConfirmSubmitButton>
                          </form>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-300">-</span>
                      )}
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                      금일 등록된 주문이 없습니다.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        <p className="text-xs text-slate-400">
          * 위탁출력은 출력 시 바코드번호가 부여되고, 집화완료 시점에 송장번호가 함께 표시됩니다. 직접출력은 처음 출력할 때 송장번호가 부여됩니다.
        </p>
      </div>
    </AppShell>
  );
}
