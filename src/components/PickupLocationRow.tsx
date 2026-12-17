"use client";

import { useState } from "react";
import { AddressSearchField } from "@/components/AddressSearchField";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { PickupTimeField } from "@/components/PickupTimeField";

type Location = {
  id: string;
  name: string;
  address: string;
  zipcode: string | null;
  phone: string | null;
  manager: string | null;
  timeNote: string | null;
  isDefault: boolean;
};

export function PickupLocationRow({
  location,
  companyName,
  updateAction,
  deleteAction,
  setDefaultAction,
}: {
  location: Location;
  companyName: string;
  updateAction: (formData: FormData) => void;
  deleteAction: (formData: FormData) => void;
  setDefaultAction: (formData: FormData) => void;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <div className="bg-slate-50 rounded-xl p-4">
        <form
          action={async (fd) => {
            await updateAction(fd);
            setEditing(false);
          }}
          className="grid grid-cols-2 md:grid-cols-4 gap-3 items-start"
        >
          <input type="hidden" name="locationId" value={location.id} />
          <div>
            <label className="block text-xs text-slate-500 mb-1">집화지명</label>
            <input name="name" defaultValue={location.name} required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <AddressSearchField
            defaultAddress={location.address}
            defaultZipcode={location.zipcode ?? ""}
            required
            searchOnly
            addressWrapperClassName="col-span-2"
          />
          <div>
            <label className="block text-xs text-slate-500 mb-1">전화번호</label>
            <input name="phone" defaultValue={location.phone ?? ""} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">담당자</label>
            <input name="manager" defaultValue={location.manager ?? ""} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="col-span-2 md:col-span-3">
            <label className="block text-xs text-slate-500 mb-1">집화예정시간 (24시간 기준, 1차/2차 집화가 있으면 추가)</label>
            <PickupTimeField defaultValue={location.timeNote ?? ""} />
          </div>
          <div className="col-span-2 md:col-span-4 flex items-center gap-2">
            <button type="submit" className="bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-4 py-1.5 text-xs font-medium transition">
              저장
            </button>
            <button type="button" onClick={() => setEditing(false)} className="text-xs text-slate-500 hover:underline px-3 py-1.5">
              취소
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-3">
      <div className="text-sm">
        <p className="font-medium text-slate-800">
          {companyName}-{location.name}
          {location.isDefault && <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-brand-navy/8 text-brand-navy">기본</span>}
        </p>
        <p className="text-slate-600 mt-1">
          {location.address} {location.zipcode && `(${location.zipcode})`}
        </p>
        <p className="text-xs text-slate-400 mt-0.5">
          {location.phone ?? "전화번호 없음"} · 담당자 {location.manager ?? "-"}
        </p>
        <p className="text-xs text-slate-400">집화예정: {location.timeNote ?? "-"}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {!location.isDefault && (
          <form action={setDefaultAction}>
            <input type="hidden" name="locationId" value={location.id} />
            <button type="submit" className="text-xs text-brand-navy hover:underline">
              기본으로 지정
            </button>
          </form>
        )}
        <button type="button" onClick={() => setEditing(true)} className="text-xs text-brand-navy hover:underline">
          수정
        </button>
        {!location.isDefault && (
          <form action={deleteAction} className="contents">
            <input type="hidden" name="locationId" value={location.id} />
            <ConfirmSubmitButton confirmMessage="이 집화지를 삭제하시겠습니까?" className="text-xs text-brand-red hover:underline">
              삭제
            </ConfirmSubmitButton>
          </form>
        )}
      </div>
    </div>
  );
}
