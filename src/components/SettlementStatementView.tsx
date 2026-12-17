"use client";

import { useEffect } from "react";
import { sizeLabel, formatWon } from "@/lib/labels";
import { OPERATOR_COMPANY } from "@/lib/companyInfo";

export type StatementData = {
  clientId: string;
  clientName: string;
  businessNo: string | null;
  address: string | null;
  contactName: string | null;
  contactPhone: string | null;
  rows: { day: string; counts: Record<string, number>; amount: number }[];
  totalBySize: Record<string, number>;
  manualItems: { label: string; amount: number; reason: string }[];
  grandTotal: number; // 사이즈별 정산금액 합계 + 수기정산 항목 합계
};

const SIZES = ["XS", "S", "M", "L1", "L2", "IRREGULAR"];

export function SettlementStatementView({ month, statements }: { month: string; statements: StatementData[] }) {
  useEffect(() => {
    requestAnimationFrame(() => window.print());
  }, []);

  return (
    <div>
      <style>{`
        @page { size: A4; margin: 15mm; }
        html, body { margin: 0; background: #e5e7eb; }
        .stmt-page {
          width: 210mm;
          min-height: 267mm;
          background: white;
          margin: 0 auto 8px auto;
          padding: 12mm;
          box-sizing: border-box;
          page-break-after: always;
          font-family: 'Malgun Gothic', sans-serif;
        }
        .stmt-page:last-child { page-break-after: auto; }
        table.stmt-table { width: 100%; border-collapse: collapse; font-size: 12px; }
        table.stmt-table th, table.stmt-table td { border: 1px solid #cbd5e1; padding: 5px 6px; }
        table.stmt-table th { background: #f8fafc; }
        .party-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; font-size: 12px; }
        .no-print { display: none !important; }
        @media print { html, body { background: white; } }
        @media screen { .stmt-page { box-shadow: 0 1px 4px rgba(0,0,0,0.15); } }
      `}</style>

      <div className="no-print" style={{ padding: 16, fontFamily: "sans-serif", fontSize: 13 }}>
        <button onClick={() => window.print()} style={{ background: "#1B2A51", color: "white", border: "none", borderRadius: 8, padding: "8px 16px", fontSize: 13, cursor: "pointer" }}>
          인쇄
        </button>
      </div>

      {statements.map((s) => (
        <div className="stmt-page" key={s.clientId}>
          <h1 style={{ textAlign: "center", fontSize: 20, fontWeight: 700, letterSpacing: 4, marginBottom: 4 }}>정 산 명 세 서</h1>
          <p style={{ textAlign: "center", fontSize: 13, color: "#64748b", marginBottom: 20 }}>정산월: {month}</p>

          <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
            <div className="party-box" style={{ flex: 1 }}>
              <p style={{ fontWeight: 700, marginBottom: 6 }}>공급받는자 (고객사)</p>
              <p>상호: {s.clientName}</p>
              <p>사업자번호: {s.businessNo ?? "-"}</p>
              <p>주소: {s.address ?? "-"}</p>
              <p>
                담당자: {s.contactName ?? "-"} ({s.contactPhone ?? "-"})
              </p>
            </div>
            <div className="party-box" style={{ flex: 1 }}>
              <p style={{ fontWeight: 700, marginBottom: 6 }}>공급자 (운영사)</p>
              <p>상호: {OPERATOR_COMPANY.name}</p>
              <p>사업자번호: {OPERATOR_COMPANY.businessNo}</p>
              <p>대표자: {OPERATOR_COMPANY.ceo}</p>
              <p>주소: {OPERATOR_COMPANY.address}</p>
            </div>
          </div>

          <table className="stmt-table">
            <thead>
              <tr>
                <th>일자</th>
                {SIZES.map((sz) => (
                  <th key={sz} style={{ textAlign: "right" }}>
                    {sizeLabel[sz]}
                  </th>
                ))}
                <th style={{ textAlign: "right" }}>정산금액</th>
              </tr>
            </thead>
            <tbody>
              {s.rows.map((r) => (
                <tr key={r.day}>
                  <td>{r.day}</td>
                  {SIZES.map((sz) => (
                    <td key={sz} style={{ textAlign: "right" }}>
                      {r.counts[sz] || "-"}
                    </td>
                  ))}
                  <td style={{ textAlign: "right" }}>{formatWon(r.amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ fontWeight: 700, background: "#f8fafc" }}>
                <td>합계</td>
                {SIZES.map((sz) => (
                  <td key={sz} style={{ textAlign: "right" }}>
                    {s.totalBySize[sz]}
                  </td>
                ))}
                <td style={{ textAlign: "right" }}>{formatWon(s.grandTotal)}</td>
              </tr>
            </tfoot>
          </table>

          {s.manualItems.length > 0 && (
            <table className="stmt-table" style={{ marginTop: 12 }}>
              <thead>
                <tr>
                  <th>정산항목</th>
                  <th>신청사유</th>
                  <th style={{ textAlign: "right" }}>정산금액</th>
                </tr>
              </thead>
              <tbody>
                {s.manualItems.map((m, i) => (
                  <tr key={i}>
                    <td>{m.label}</td>
                    <td>{m.reason}</td>
                    <td style={{ textAlign: "right" }}>{formatWon(m.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <p style={{ fontSize: 11, color: "#94a3b8", marginTop: 10 }}>* 상기 금액은 VAT 별도이며, 계약판가 기준으로 산정되었습니다.</p>

          <div style={{ marginTop: 40, textAlign: "right", fontSize: 13 }}>
            <p>{OPERATOR_COMPANY.name} (인)</p>
          </div>
        </div>
      ))}
    </div>
  );
}
