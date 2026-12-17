import { requireOperator } from "@/lib/guard";
import { xlsxResponse } from "@/lib/excel";
import { sizeLabel, formatWon } from "@/lib/labels";
import { computeEffectiveSettlementRows, getManualSettlementItems, SIZES } from "@/lib/settlement";

export async function GET(request: Request) {
  await requireOperator();
  const { searchParams } = new URL(request.url);
  const month = searchParams.get("month") ?? "";
  const client = searchParams.get("client") ?? "";

  const fromDate = new Date(`${month}-01T00:00:00`);
  const toDate = new Date(fromDate);
  toDate.setMonth(toDate.getMonth() + 1);
  toDate.setDate(0);
  toDate.setHours(23, 59, 59, 999);

  const [{ rows }, manualItems] = await Promise.all([
    computeEffectiveSettlementRows(fromDate, toDate, month, client || undefined),
    getManualSettlementItems(month, client || undefined),
  ]);

  const excelRows = [
    ...rows.map((r) => ({
      고객명: r.clientName,
      구분: "일반정산",
      주문일자: r.day,
      ...Object.fromEntries(SIZES.map((s) => [sizeLabel[s], r.counts[s] || ""])),
      정산항목: "",
      신청사유: "",
      정산금액: formatWon(r.amount),
    })),
    ...manualItems.map((m) => ({
      고객명: m.clientName,
      구분: "수기정산",
      주문일자: "",
      ...Object.fromEntries(SIZES.map((s) => [sizeLabel[s], ""])),
      정산항목: m.label,
      신청사유: m.reason,
      정산금액: formatWon(m.amount),
    })),
  ];

  return xlsxResponse(excelRows, "정산관리", `정산내역_${month}.xlsx`);
}
