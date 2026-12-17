import * as XLSX from "xlsx";

export function toXlsxBuffer(rows: Record<string, unknown>[], sheetName: string, colWidths?: number[]): Buffer {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  if (colWidths) {
    worksheet["!cols"] = colWidths.map((w) => ({ wch: w }));
  }
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export function xlsxResponse(rows: Record<string, unknown>[], sheetName: string, filename: string, colWidths?: number[]) {
  const buffer = toXlsxBuffer(rows, sheetName, colWidths);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(filename)}"`,
    },
  });
}
