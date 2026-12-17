"use client";

import { useState } from "react";
import { AddressSearchField } from "@/components/AddressSearchField";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";

type Sender = {
  id: string;
  name: string;
  address: string;
  zipcode: string | null;
  phone: string | null;
  isDefault: boolean;
  pickupLocationId: string | null;
  defaultPrintType: string | null;
};

type Location = { id: string; name: string; isDefault: boolean };

const printTypeText: Record<string, string> = { ENTRUST: "위탁출력", DIRECT: "직접출력" };

export function SenderRow({
  sender,
  locations,
  updateAction,
  deleteAction,
}: {
  sender: Sender;
  locations: Location[];
  updateAction: (formData: FormData) => Promise<void>;
  deleteAction: (formData: FormData) => void;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <tr>
        <td colSpan={7} className="px-4 py-3 bg-slate-50">
          <form
            action={async (fd) => {
              await updateAction(fd);
              setEditing(false);
            }}
            className="grid grid-cols-4 gap-3 items-start"
          >
            <input type="hidden" name="senderId" value={sender.id} />
            <div>
              <label className="block text-xs text-slate-500 mb-1">발송인명</label>
              <input name="name" defaultValue={sender.name} required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <AddressSearchField
              defaultAddress={sender.address}
              defaultZipcode={sender.zipcode ?? ""}
              required
              searchOnly
              addressWrapperClassName="col-span-2"
            />
            <div>
              <label className="block text-xs text-slate-500 mb-1">전화번호</label>
              <input name="phone" defaultValue={sender.phone ?? ""} required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">집화지선택</label>
              <select name="pickupLocationId" defaultValue={sender.pickupLocationId ?? ""} required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                    {l.isDefault ? " (기본)" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-slate-500 mb-1">기본출력방식</label>
              <div className="flex items-center gap-4 pt-1.5">
                <label className="flex items-center gap-1.5 text-sm">
                  <input type="radio" name="defaultPrintType" value="ENTRUST" defaultChecked={(sender.defaultPrintType ?? "ENTRUST") === "ENTRUST"} className="accent-brand-navy" /> 위탁출력
                </label>
                <label className="flex items-center gap-1.5 text-sm">
                  <input type="radio" name="defaultPrintType" value="DIRECT" defaultChecked={sender.defaultPrintType === "DIRECT"} className="accent-brand-navy" /> 직접출력
                </label>
              </div>
            </div>
            <div className="col-span-4 flex items-center gap-2">
              <button type="submit" className="bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-4 py-1.5 text-xs font-medium transition">
                저장
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="text-xs text-slate-500 hover:underline px-3 py-1.5"
              >
                취소
              </button>
            </div>
          </form>
        </td>
      </tr>
    );
  }

  const locationName = locations.find((l) => l.id === sender.pickupLocationId)?.name ?? "-";

  return (
    <tr>
      <td className="px-4 py-2">{sender.name}</td>
      <td className="px-4 py-2">{sender.address}</td>
      <td className="px-4 py-2">{sender.zipcode ?? "-"}</td>
      <td className="px-4 py-2">{sender.phone ?? "-"}</td>
      <td className="px-4 py-2">{locationName}</td>
      <td className="px-4 py-2">{printTypeText[sender.defaultPrintType ?? "ENTRUST"]}</td>
      <td className="px-4 py-2">
        <div className="flex items-center gap-2">
          {sender.isDefault && <span className="text-xs px-2 py-0.5 rounded-full bg-brand-navy/8 text-brand-navy">기본</span>}
          <button type="button" onClick={() => setEditing(true)} className="text-xs text-brand-navy hover:underline">
            수정
          </button>
          {!sender.isDefault && (
            <form action={deleteAction} className="contents">
              <input type="hidden" name="senderId" value={sender.id} />
              <ConfirmSubmitButton confirmMessage="이 발송인을 삭제하시겠습니까?" className="text-xs text-brand-red hover:underline">
                삭제
              </ConfirmSubmitButton>
            </form>
          )}
        </div>
      </td>
    </tr>
  );
}
