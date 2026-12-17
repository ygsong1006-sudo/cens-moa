"use client";

import { useEffect } from "react";
import { sizeLabel } from "@/lib/labels";

type InvoiceData = {
  orderNo: string;
  invoiceNo: string;
  recipientName: string;
  recipientAddr: string;
  recipientPhone: string;
  deliveryMessage: string | null;
  senderName: string;
  size: string;
  boxLabel: string; // 예: "1/2" — 이 박스가 전체 수량 중 몇 번째인지 (수량 1건이면 "1")
};

const PER_PAGE = 4; // CJ대한통운 5인치 표준 운송장(가로 100mm x 세로 124mm) 실사이즈로 A4 한 장에 2x2 배치

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export function InvoiceLabel({
  invoices,
  backHref,
  backLabel,
}: {
  invoices: InvoiceData[];
  backHref: string;
  backLabel: string;
}) {
  useEffect(() => {
    let cancelled = false;
    import("jsbarcode").then(({ default: JsBarcode }) => {
      if (cancelled) return;
      document.querySelectorAll<SVGSVGElement>("svg[data-barcode]").forEach((el) => {
        const value = el.getAttribute("data-value") || "";
        if (!value) return;
        try {
          JsBarcode(el, value, { format: "CODE128", displayValue: false, margin: 0, height: 24, width: 1 });
        } catch {
          // 바코드 생성 실패 시 빈 SVG로 남김 — 운송장번호 텍스트는 그대로 표시됨
        }
      });
      requestAnimationFrame(() => window.print());
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const pages = chunk(invoices, PER_PAGE);

  return (
    <div>
      <style>{`
        @page { size: A4; margin: 0; }
        html, body { margin: 0; padding: 0; background: #e5e7eb; }
        .invoice-page {
          width: 210mm;
          height: 297mm;
          padding: 4mm;
          box-sizing: border-box;
          display: grid;
          grid-template-columns: repeat(2, 100mm);
          grid-template-rows: repeat(2, 124mm);
          gap: 4mm;
          justify-content: center;
          background: white;
          margin: 0 auto 8px auto;
          page-break-after: always;
        }
        .invoice-page:last-child { page-break-after: auto; margin-bottom: 0; }
        .invoice-card {
          width: 100mm;
          height: 124mm;
          border: 1.5px solid #1B2A51;
          border-radius: 2mm;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          font-family: sans-serif;
          overflow: hidden;
        }
        .invoice-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1.5mm 2.5mm;
          border-bottom: 1.5px solid #1B2A51;
        }
        .invoice-head .label { font-size: 7px; color: #1B2A51; font-weight: bold; }
        .invoice-head .no { font-size: 10px; font-weight: bold; letter-spacing: 0.5px; }
        .invoice-head .brand { font-size: 9px; font-weight: bold; color: #1B2A51; text-align: right; }
        .invoice-head .brand .phone { font-size: 7px; font-weight: normal; color: #475569; }
        .invoice-barcode { padding: 1mm 2.5mm; border-bottom: 1px solid #cbd5e1; }
        .invoice-body { flex: 1; display: flex; min-height: 0; }
        .invoice-side {
          writing-mode: vertical-rl;
          text-orientation: upright;
          background: #1B2A51;
          color: white;
          font-size: 8px;
          font-weight: bold;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1mm 1mm;
          letter-spacing: 1.5px;
        }
        .invoice-main { flex: 1; padding: 1.5mm 2.5mm; display: flex; flex-direction: column; gap: 1mm; overflow: hidden; }
        .invoice-row { font-size: 8px; color: #1e293b; line-height: 1.3; }
        .invoice-row .k { color: #64748b; font-size: 7px; margin-right: 3px; }
        .invoice-name { font-size: 10px; font-weight: bold; }
        .invoice-footer { display: flex; border-top: 1.5px solid #1B2A51; }
        .invoice-footer > div { flex: 1; padding: 1mm 2mm; font-size: 7px; border-right: 1px solid #cbd5e1; }
        .invoice-footer > div:last-child { border-right: none; }
        .invoice-footer .v { font-size: 8px; font-weight: bold; margin-top: 0.5mm; }
        .invoice-sender { padding: 1mm 2.5mm; border-top: 1px solid #cbd5e1; font-size: 7px; }
        .invoice-notice {
          padding: 1mm 2.5mm;
          border-top: 1px solid #cbd5e1;
          font-size: 5.5px;
          color: #64748b;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 2mm;
        }
        .invoice-notice span:first-child { flex: 1; }
        @media print {
          html, body { background: white; }
          .no-print { display: none !important; }
          .invoice-page { box-shadow: none; margin: 0; }
        }
        @media screen {
          .invoice-page { box-shadow: 0 1px 4px rgba(0,0,0,0.15); }
        }
      `}</style>

      <div className="no-print" style={{ padding: 16, fontFamily: "sans-serif", fontSize: 13, color: "#334155" }}>
        <p style={{ marginBottom: 8 }}>
          CJ대한통운 운송장 양식으로 인쇄를 준비했습니다. 인쇄 대화상자에서 용지 크기는 <strong>A4</strong>, 배율은{" "}
          <strong>100%(맞춤/축소 없이)</strong>, 여백은 <strong>없음(0)</strong>으로 설정한 뒤 인쇄해 주세요.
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
        <div className="invoice-page" key={pageIdx}>
          {page.map((inv) => (
            <div className="invoice-card" key={inv.orderNo}>
              <div className="invoice-head">
                <div>
                  <div className="label">운송장번호</div>
                  <div className="no">{inv.invoiceNo}</div>
                </div>
                <div className="brand">
                  대한통운
                  <div className="phone">1588-1255</div>
                </div>
              </div>
              <div className="invoice-barcode">
                <svg data-barcode data-value={inv.invoiceNo} style={{ width: "100%", height: 18 }} />
              </div>
              <div className="invoice-body">
                <div className="invoice-side">받는분</div>
                <div className="invoice-main">
                  <div className="invoice-name">{inv.recipientName}</div>
                  <div className="invoice-row">{inv.recipientAddr}</div>
                  <div className="invoice-row">{inv.recipientPhone}</div>
                  {inv.deliveryMessage && (
                    <div className="invoice-row">
                      <span className="k">배송메시지</span>
                      {inv.deliveryMessage}
                    </div>
                  )}
                </div>
              </div>
              <div className="invoice-sender">
                <span style={{ color: "#64748b", fontSize: 10, marginRight: 6 }}>보내는분</span>
                {inv.senderName}
              </div>
              <div className="invoice-footer">
                <div>
                  박스번호
                  <div className="v">{inv.boxLabel} ({sizeLabel[inv.size] ?? inv.size})</div>
                </div>
                <div>
                  운임
                  <div className="v">-</div>
                </div>
                <div>
                  정산
                  <div className="v">-</div>
                </div>
              </div>
              <div className="invoice-notice">
                <span>고객님(받는 분)의 소중한 상품을 안전하게 배송하겠습니다. 개인정보 유출우려가 있으니 운송장은 폐기바랍니다.</span>
                <span style={{ fontWeight: "bold", color: "#1B2A51" }}>주문번호 {inv.orderNo}</span>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
