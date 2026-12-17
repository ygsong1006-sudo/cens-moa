import { notFound } from "next/navigation";
import { requireClient } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { clientNav } from "@/lib/nav";
import { sizeLabel } from "@/lib/labels";
import { AddressSearchField } from "@/components/AddressSearchField";
import { DeliveryMessageField } from "@/components/DeliveryMessageField";
import { ErrorBanner } from "@/components/ErrorBanner";
import { updateOrderEditAction } from "./actions";

export default async function ClientOrderEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireClient();
  const { id } = await params;
  const { error } = await searchParams;

  const [order, senders] = await Promise.all([
    prisma.order.findUnique({ where: { id, clientId: session.clientId! } }),
    prisma.sender.findMany({ where: { clientId: session.clientId! }, orderBy: { isDefault: "desc" } }),
  ]);

  if (!order) notFound();
  if (order.progress !== "REGISTERED") {
    return (
      <AppShell role="고객사" orgName={session.orgName} userName={session.name} navItems={clientNav} currentPath="/client/orders/new">
        <PageHeader title="주문 수정" breadcrumb="주문관리 > 주문등록 > 수정" />
        <div className="p-8">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-600">
            집화가 확정된 주문은 더 이상 수정할 수 없습니다.
            <a href="/client/orders/new" className="text-brand-navy hover:underline ml-2">
              주문등록으로 돌아가기
            </a>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell role="고객사" orgName={session.orgName} userName={session.name} navItems={clientNav} currentPath="/client/orders/new">
      <PageHeader title="주문 수정" breadcrumb="주문관리 > 주문등록 > 수정" />
      <div className="p-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 max-w-4xl space-y-3">
          <ErrorBanner message={error} />
          <p className="text-sm font-medium text-slate-700 mb-3">
            주문번호 <span className="font-mono">{order.orderNo}</span> 수정
          </p>
          <form action={updateOrderEditAction} className="space-y-3">
            <input type="hidden" name="orderId" value={order.id} />
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">보내는분</label>
                <select name="senderId" defaultValue={order.senderId ?? ""} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  {senders.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                      {s.isDefault ? " (기본)" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">품명</label>
                <input name="productName" defaultValue={order.productName} required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">수량</label>
                <input name="quantity" type="number" min={1} defaultValue={order.quantity} required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-5 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">받으시는분 성명/기업명</label>
                <input name="recipientName" defaultValue={order.recipientName} required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <AddressSearchField
                addressName="recipientAddr"
                zipcodeName="recipientZipcode"
                defaultAddress={order.recipientAddr}
                defaultZipcode={order.recipientZipcode ?? ""}
                required
                addressWrapperClassName="col-span-2"
              />
              <div>
                <label className="block text-xs text-slate-500 mb-1">전화번호</label>
                <input name="recipientPhone" defaultValue={order.recipientPhone} required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3">
              <div className="col-span-2">
                <DeliveryMessageField defaultValue={order.deliveryMessage ?? ""} />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">사이즈</label>
                <select name="requestedSize" defaultValue={order.requestedSize} required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  {Object.entries(sizeLabel).map(([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">출력형태</label>
                <select name="printType" defaultValue={order.printType} required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  <option value="ENTRUST">위탁출력</option>
                  <option value="DIRECT">직접출력</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button type="submit" className="bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-6 py-2 text-sm font-medium transition">
                저장
              </button>
              <a href="/client/orders/new" className="text-sm text-slate-500 hover:underline px-3 py-2">
                취소
              </a>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
