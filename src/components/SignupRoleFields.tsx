"use client";

import { useState } from "react";
import { AddressSearchField } from "@/components/AddressSearchField";
import { FileUploadButton } from "@/components/FileUploadButton";

export function SignupRoleFields({
  defaultCompanyName,
  defaultBusinessNo,
  defaultPickupAddress,
  defaultPickupZipcode,
}: {
  defaultCompanyName?: string;
  defaultBusinessNo?: string;
  defaultPickupAddress?: string;
  defaultPickupZipcode?: string;
}) {
  // 고객사가 먼저 나오도록 기본값도 client로 둠
  const [applyAs, setApplyAs] = useState<"client" | "operator">("client");

  return (
    <>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">신청 유형</label>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-sm cursor-pointer has-[:checked]:border-brand-navy has-[:checked]:bg-brand-navy/5 has-[:checked]:text-brand-navy has-[:checked]:font-medium transition">
            <input
              type="radio"
              name="applyAs"
              value="client"
              checked={applyAs === "client"}
              onChange={() => setApplyAs("client")}
              required
              className="accent-brand-navy"
            />
            고객사
          </label>
          <label className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-sm cursor-pointer has-[:checked]:border-brand-navy has-[:checked]:bg-brand-navy/5 has-[:checked]:text-brand-navy has-[:checked]:font-medium transition">
            <input
              type="radio"
              name="applyAs"
              value="operator"
              checked={applyAs === "operator"}
              onChange={() => setApplyAs("operator")}
              required
              className="accent-brand-navy"
            />
            운영자
          </label>
        </div>
      </div>

      {/* 라디오를 왔다갔다 눌러도 입력해둔 값(파일첨부 포함)이 사라지지 않도록, 조건부 렌더링(마운트/언마운트)
          대신 hidden으로 숨김만 처리 — DOM에 계속 남아있어야 브라우저가 각 입력의 값을 그대로 유지함 */}
      <div hidden={applyAs !== "operator"}>
        <label className="block text-sm font-medium text-slate-700 mb-1">소속 회사</label>
        <input value="센터스토어" disabled className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500" />
      </div>
      <div hidden={applyAs !== "client"} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">회사명</label>
          <input
            name="companyName"
            required={applyAs === "client"}
            defaultValue={defaultCompanyName}
            placeholder="예: AA물류"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            이미 등록된 회사의 담당자를 추가하는 경우, 같은 사업자번호로 신청하면 자동으로 같은 회사로 연결됩니다.
          </p>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">사업자번호</label>
          <input
            name="businessNo"
            required={applyAs === "client"}
            defaultValue={defaultBusinessNo}
            placeholder="000-00-00000"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <AddressSearchField
          addressName="pickupAddress"
          zipcodeName="pickupZipcode"
          defaultAddress={defaultPickupAddress}
          defaultZipcode={defaultPickupZipcode}
          required={applyAs === "client"}
          searchOnly
        />
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">사업자등록증 사본</label>
          <FileUploadButton
            name="attachment"
            required={applyAs === "client"}
            accept=".pdf,.jpg,.jpeg,.png,.gif,.doc,.docx"
            buttonLabel="사업자등록증 등록"
          />
        </div>
      </div>
    </>
  );
}
