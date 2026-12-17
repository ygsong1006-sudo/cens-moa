"use client";

export function PrintButton({ printed }: { printed: boolean }) {
  return (
    <button
      type="submit"
      onClick={(e) => {
        if (printed && !confirm("재출력하시겠습니까?")) {
          e.preventDefault();
        }
      }}
      className={`text-xs rounded-lg px-2 py-1 transition ${
        printed ? "bg-white border border-slate-300 text-slate-600 hover:bg-slate-50" : "bg-brand-navy hover:bg-brand-navy-dark text-white"
      }`}
    >
      {printed ? "재출력" : "출력"}
    </button>
  );
}
