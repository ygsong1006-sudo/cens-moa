"use client";

import { useEffect } from "react";
import { sizeLabel } from "@/lib/labels";

type LabelData = {
  orderNo: string;
  code: string; // 바코드로 그릴 값 — 고객사 화면에서는 임시 바코드번호, 운영사 화면에서는 실제 CJ 운송장번호
  recipientName: string;
  senderName: string;
  size: string;
};

const COLS = 5;
const ROWS = 13;
const PER_PAGE = COLS * ROWS; // 65 — 폼텍 LS-3100 (A4, 65칸, 38.1x21.2mm)

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export function LabelSheet({
  labels,
  backHref = "/client/orders/new",
  backLabel = "주문등록으로 돌아가기",
  noticeText = "폼텍 LS-3100 바코드 라벨(A4, 65칸, 38.1×21.2mm) 규격으로 인쇄를 준비했습니다.",
}: {
  labels: LabelData[];
  backHref?: string;
  backLabel?: string;
  noticeText?: string;
}) {
  useEffect(() => {
    let cancelled = false;
    import("jsbarcode").then(({ default: JsBarcode }) => {
      if (cancelled) return;
      document.querySelectorAll<SVGSVGElement>("svg[data-barcode]").forEach((el) => {
        const value = el.getAttribute("data-value") || "";
        if (!value) return;
        try {
          JsBarcode(el, value, {
            format: "CODE128",
            displayValue: false,
            margin: 0,
            height: 32,
            width: 1.1,
          });
        } catch {
          // 바코드 생성 실패 시 빈 SVG로 남김 — 라벨 텍스트는 그대로 표시됨
        }
      });
      requestAnimationFrame(() => window.print());
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const pages = chunk(labels, PER_PAGE);

  return (
    <div>
      <style>{`
        @page { size: A4; margin: 0; }
        html, body { margin: 0; padding: 0; background: #e5e7eb; }
        .label-page {
          width: 210mm;
          height: 297mm;
          padding: 10.7mm 9.75mm;
          box-sizing: border-box;
          display: grid;
          grid-template-columns: repeat(${COLS}, 38.1mm);
          grid-template-rows: repeat(${ROWS}, 21.2mm);
          background: white;
          margin: 0 auto 8px auto;
          page-break-after: always;
        }
        .label-page:last-child { page-break-after: auto; margin-bottom: 0; }
        .label-cell {
          width: 38.1mm;
          height: 21.2mm;
          box-sizing: border-box;
          padding: 1mm 1.5mm;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }
        .label-cell svg { width: 34mm; height: 9mm; display: block; }
        .label-cell .label-text { font-size: 6.5px; line-height: 1.3; text-align: center; font-family: monospace; margin-top: 0.5mm; }
        @media print {
          html, body { background: white; }
          .no-print { display: none !important; }
          .label-page { box-shadow: none; margin: 0; }
        }
        @media screen {
          .label-page { box-shadow: 0 1px 4px rgba(0,0,0,0.15); }
        }
      `}</style>

      <div className="no-print" style={{ padding: 16, fontFamily: "sans-serif", fontSize: 13, color: "#334155" }}>
        <p style={{ marginBottom: 8 }}>
          {noticeText} 인쇄 대화상자에서 용지 크기는{" "}
          <strong>A4</strong>, 배율은 <strong>100%(맞춤/축소 없이)</strong>, 여백은 <strong>없음(0)</strong>으로 설정한 뒤 LS-3100 라벨지를 넣고 인쇄해 주세요.
        </p>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={() => window.print()}
            style={{ background: "#1B2A51", color: "white", border: "none", borderRadius: 8, padding: "8px 16px", fontSize: 13, cursor: "pointer" }}
          >
            인쇄
          </button>
          <a href={backHref} style={{ color: "#1B2A51", alignSelf: "center", fontSize: 13 }}>
            {backLabel}
          </a>
        </div>
      </div>

      {pages.map((page, pageIdx) => (
        <div className="label-page" key={pageIdx}>
          {page.map((l) => (
            <div className="label-cell" key={l.orderNo}>
              <svg data-barcode data-value={l.code} />
              <div className="label-text">
                {l.orderNo} · {sizeLabel[l.size] ?? l.size}
                <br />
                {l.senderName} → {l.recipientName}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
