"use client";

import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    daum?: {
      Postcode: new (options: { oncomplete: (data: DaumPostcodeResult) => void; width?: string; height?: string }) => {
        embed: (el: HTMLElement) => void;
      };
    };
  }
}

type DaumPostcodeResult = {
  zonecode: string;
  address: string;
  roadAddress: string;
  jibunAddress: string;
};

export function AddressSearchField({
  addressName = "address",
  zipcodeName = "zipcode",
  defaultAddress = "",
  defaultZipcode = "",
  required = false,
  addressWrapperClassName = "",
  searchOnly = false,
}: {
  addressName?: string;
  zipcodeName?: string;
  defaultAddress?: string;
  defaultZipcode?: string;
  required?: boolean;
  addressWrapperClassName?: string;
  // true면 주소/우편번호를 직접 타이핑할 수 없게 막고 반드시 주소찾기 팝업으로만 채우도록 함 —
  // 오타로 인한 배송지 오류를 막기 위함(수취인 주소, 발송인/집화지 주소 등 실제 배송에 쓰이는 주소)
  searchOnly?: boolean;
}) {
  const [address, setAddress] = useState(defaultAddress);
  const [zipcode, setZipcode] = useState(defaultZipcode);
  const [detail, setDetail] = useState("");
  const [showModal, setShowModal] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showModal || !containerRef.current) return;
    if (!window.daum) {
      alert("주소 검색 서비스를 불러오는 중입니다. 잠시 후 다시 시도해 주세요.");
      setShowModal(false);
      return;
    }
    containerRef.current.innerHTML = "";
    new window.daum.Postcode({
      width: "100%",
      height: "100%",
      oncomplete: (data) => {
        setAddress(data.roadAddress || data.address);
        setZipcode(data.zonecode);
        setDetail("");
        setShowModal(false);
      },
    }).embed(containerRef.current);
  }, [showModal]);

  return (
    <>
      <div className={addressWrapperClassName}>
        <label className="block text-xs text-slate-500 mb-1">주소</label>
        <div className="flex gap-1.5">
          <input
            type="text"
            value={address}
            onChange={searchOnly ? undefined : (e) => setAddress(e.target.value)}
            onClick={searchOnly ? () => setShowModal(true) : undefined}
            readOnly={searchOnly}
            placeholder={searchOnly ? "주소찾기를 클릭해 입력하세요" : "주소찾기를 클릭하거나 직접 입력하세요"}
            className={`flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm ${searchOnly ? "cursor-pointer bg-slate-50" : ""}`}
          />
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="shrink-0 text-xs bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-3"
          >
            주소찾기
          </button>
        </div>
        <input
          type="text"
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          placeholder="상세주소 입력"
          className="w-full mt-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input type="hidden" name={addressName} value={detail ? `${address} ${detail}` : address} required={required} />
      </div>
      <div>
        <label className="block text-xs text-slate-500 mb-1">우편번호</label>
        <input
          type="text"
          name={zipcodeName}
          value={zipcode}
          onChange={searchOnly ? undefined : (e) => setZipcode(e.target.value)}
          readOnly={searchOnly}
          placeholder={searchOnly ? "주소찾기로 자동입력됩니다" : "자동입력 (또는 직접 입력)"}
          className={`w-full rounded-lg border border-slate-300 px-3 py-2 text-sm ${searchOnly ? "bg-slate-50" : ""}`}
        />
      </div>

      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white rounded-2xl overflow-hidden shadow-xl w-full max-w-md"
            style={{ height: 480 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100">
              <p className="text-sm font-medium text-slate-700">주소 검색</p>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>
            <div ref={containerRef} style={{ width: "100%", height: "calc(100% - 41px)" }} />
          </div>
        </div>
      )}
    </>
  );
}
