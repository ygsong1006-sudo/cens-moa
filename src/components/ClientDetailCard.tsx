"use client";

import { useState } from "react";
import { sizeLabel } from "@/lib/labels";
import { AddressSearchField } from "@/components/AddressSearchField";
import { FileUploadButton } from "@/components/FileUploadButton";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { PickupLocationRow } from "@/components/PickupLocationRow";
import { PickupTimeField } from "@/components/PickupTimeField";

export type PickupLocationDetail = {
  id: string;
  name: string;
  address: string;
  zipcode: string | null;
  phone: string | null;
  manager: string | null;
  timeNote: string | null;
  isDefault: boolean;
};

export type ClientDetail = {
  id: string;
  code: string;
  name: string;
  businessNo: string | null;
  contactName: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  note: string | null;
  active: boolean;
  attachmentUrl: string | null;
  attachmentName: string | null;
  prices: Record<string, number>;
  pickupLocations: PickupLocationDetail[];
};

const SIZE_KEYS = ["XS", "S", "M", "L1", "L2", "IRREGULAR"];

export function ClientDetailCard({
  client,
  updateAction,
  toggleActiveAction,
  uploadAttachmentAction,
  viewAsClientAction,
  addPickupLocationAction,
  updatePickupLocationAction,
  deletePickupLocationAction,
  setDefaultPickupLocationAction,
}: {
  client: ClientDetail;
  updateAction: (formData: FormData) => void;
  toggleActiveAction: (formData: FormData) => void;
  uploadAttachmentAction: (formData: FormData) => void;
  viewAsClientAction: (formData: FormData) => void;
  addPickupLocationAction: (formData: FormData) => void;
  updatePickupLocationAction: (formData: FormData) => void;
  deletePickupLocationAction: (formData: FormData) => void;
  setDefaultPickupLocationAction: (formData: FormData) => void;
}) {
  const [editing, setEditing] = useState(false);

  if (!editing) {
    return (
      <div className={`bg-white rounded-2xl border p-5 space-y-3 ${client.active ? "border-slate-200" : "border-slate-200 opacity-60"}`}>
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold text-slate-800">
            [{client.code}] {client.name}
            {!client.active && <span className="ml-2 text-xs text-slate-400">(비활성)</span>}
          </p>
          <div className="flex items-center gap-2">
            <form action={viewAsClientAction}>
              <input type="hidden" name="clientId" value={client.id} />
              <button type="submit" className="text-xs text-brand-navy hover:underline">
                고객 화면 보기
              </button>
            </form>
            <button type="button" onClick={() => setEditing(true)} className="text-xs bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-2 py-1">
              수정
            </button>
            <form action={toggleActiveAction}>
              <input type="hidden" name="clientId" value={client.id} />
              {client.active ? (
                <ConfirmSubmitButton
                  confirmMessage={`${client.name} 고객사를 비활성화하시겠습니까?`}
                  className="text-xs rounded-lg px-2 py-1 bg-white border border-brand-red text-brand-red hover:bg-brand-red/5"
                >
                  비활성화
                </ConfirmSubmitButton>
              ) : (
                <button type="submit" className="text-xs rounded-lg px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white">
                  활성화
                </button>
              )}
            </form>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs text-slate-600">
          <p>사업자번호: {client.businessNo ?? "-"}</p>
          <p>
            담당자: {client.contactName ?? "-"} / {client.contactPhone ?? "-"}
          </p>
          <p>이메일: {client.contactEmail ?? "-"}</p>
        </div>

        <div className="space-y-1.5">
          {client.pickupLocations.map((loc) => (
            <PickupLocationRow
              key={loc.id}
              location={loc}
              companyName={client.name}
              updateAction={updatePickupLocationAction}
              deleteAction={deletePickupLocationAction}
              setDefaultAction={setDefaultPickupLocationAction}
            />
          ))}
          <details className="text-xs">
            <summary className="cursor-pointer text-brand-navy hover:underline">+ 집화지 추가</summary>
            <form action={addPickupLocationAction} className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-2 items-start bg-slate-50 rounded-xl p-3">
              <input type="hidden" name="clientId" value={client.id} />
              <input name="name" placeholder={`집화지${client.pickupLocations.length + 1}`} className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs" />
              <AddressSearchField addressWrapperClassName="col-span-2" required searchOnly />
              <input name="phone" placeholder="전화번호" className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs" />
              <input name="manager" placeholder="담당자" className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs" />
              <div className="col-span-2">
                <PickupTimeField />
              </div>
              <button type="submit" className="text-xs bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-3 py-1.5">
                추가
              </button>
            </form>
          </details>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SIZE_KEYS.map((s) => (
            <span key={s} className="text-xs bg-slate-100 rounded-full px-2 py-0.5 text-slate-600">
              {sizeLabel[s]} {(client.prices[s] ?? 0).toLocaleString()}원
            </span>
          ))}
        </div>

        {client.note && <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-2 py-1">특기사항: {client.note}</p>}

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500">첨부자료:</span>
          {client.attachmentUrl ? (
            <a href={client.attachmentUrl} target="_blank" rel="noreferrer" className="text-brand-navy hover:underline">
              {client.attachmentName ?? "첨부파일"}
            </a>
          ) : (
            <span className="text-slate-400">없음</span>
          )}
          <form action={uploadAttachmentAction} className="flex items-center gap-1">
            <input type="hidden" name="clientId" value={client.id} />
            <FileUploadButton name="file" accept=".pdf,.jpg,.jpeg,.png,.gif,.doc,.docx" buttonLabel="사업자등록증 등록" />
            <button type="submit" className="text-xs bg-slate-600 hover:bg-slate-700 text-white rounded-lg px-2 py-0.5">
              업로드
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-brand-navy/40 p-5">
      <form action={(fd) => { updateAction(fd); setEditing(false); }} className="space-y-3">
        <input type="hidden" name="clientId" value={client.id} />
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold text-slate-800">[{client.code}] 정보 수정</p>
          <button type="button" onClick={() => setEditing(false)} className="text-xs text-slate-400 hover:text-slate-600">
            취소
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">고객명</label>
            <input name="name" defaultValue={client.name} required className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">사업자번호</label>
            <input name="businessNo" defaultValue={client.businessNo ?? ""} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">담당자명</label>
            <input name="contactName" defaultValue={client.contactName ?? ""} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">담당자 전화번호</label>
            <input name="contactPhone" defaultValue={client.contactPhone ?? ""} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
          </div>
          <div className="col-span-2">
            <label className="block text-[11px] text-slate-500 mb-1">담당자 이메일</label>
            <input name="contactEmail" type="email" defaultValue={client.contactEmail ?? ""} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
          </div>
        </div>

        <p className="text-[11px] text-slate-400">집화지 주소/예정시간은 카드 하단의 &ldquo;집화지 추가&rdquo; 및 각 집화지의 &ldquo;수정&rdquo;에서 관리합니다.</p>

        <div>
          <label className="block text-[11px] text-slate-500 mb-1">특기사항</label>
          <textarea name="note" defaultValue={client.note ?? ""} rows={2} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
        </div>

        <div>
          <p className="text-[11px] text-slate-500 mb-1">판가정보 (원, VAT별도)</p>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
            {SIZE_KEYS.map((s) => (
              <div key={s}>
                <label className="block text-[10px] text-slate-400 mb-0.5">{sizeLabel[s]}</label>
                <input name={`price_${s}`} type="number" defaultValue={client.prices[s] ?? 0} className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs" />
              </div>
            ))}
          </div>
        </div>

        <button type="submit" className="bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-4 py-2 text-sm font-medium">
          저장
        </button>
      </form>
    </div>
  );
}
