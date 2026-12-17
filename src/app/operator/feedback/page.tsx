import { requireOperator } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { operatorNav } from "@/lib/nav";
import { roleLabel, formatDateTime } from "@/lib/labels";
import { SubmitButton } from "@/components/SubmitButton";
import { markFeedbackDoneAction, reopenFeedbackAction } from "./actions";

export default async function OperatorFeedbackPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const session = await requireOperator();
  const { status } = await searchParams;
  const statusFilter = status ?? "OPEN";

  const reports = await prisma.feedbackReport.findMany({
    where: statusFilter === "all" ? {} : { status: statusFilter as "OPEN" | "DONE" },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AppShell role="운영자" orgName={session.orgName} userName={session.name} navItems={operatorNav} currentPath="/operator/feedback">
      <PageHeader title="피드백함" breadcrumb="기준정보 > 피드백함" />
      <div className="p-8 space-y-4">
        <p className="text-xs text-slate-400">
          고객사·운영자·수거기사 화면 어디서든 우측 하단 &lsquo;피드백 남기기&rsquo; 버튼으로 들어온 수정·개선 요청입니다. 처리하면 &lsquo;처리완료&rsquo;로 표시해 정리하세요.
        </p>
        <form className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 text-sm">
          <label className="flex items-center gap-1">
            <input type="radio" name="status" value="OPEN" defaultChecked={statusFilter === "OPEN"} /> 미처리
          </label>
          <label className="flex items-center gap-1">
            <input type="radio" name="status" value="DONE" defaultChecked={statusFilter === "DONE"} /> 처리완료
          </label>
          <label className="flex items-center gap-1">
            <input type="radio" name="status" value="all" defaultChecked={statusFilter === "all"} /> 전체
          </label>
          <button className="text-xs bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-3 py-1.5">조회</button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="px-3 py-2 text-left">접수일시</th>
                <th className="px-3 py-2 text-left">보낸사람</th>
                <th className="px-3 py-2 text-left">화면</th>
                <th className="px-3 py-2 text-left">내용</th>
                <th className="px-3 py-2 text-left">상태</th>
                <th className="px-3 py-2 text-left">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reports.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 text-xs text-slate-500 whitespace-nowrap">{formatDateTime(r.createdAt)}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {r.reporterName} <span className="text-xs text-slate-400">({roleLabel[r.reporterRole] ?? r.reporterRole})</span>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{r.pageUrl}</td>
                  <td className="px-3 py-2">{r.message}</td>
                  <td className="px-3 py-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${r.status === "DONE" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                      {r.status === "DONE" ? "처리완료" : "미처리"}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    {r.status === "OPEN" ? (
                      <form action={markFeedbackDoneAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <SubmitButton pendingText="처리중" className="text-xs bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-2 py-1">
                          처리완료
                        </SubmitButton>
                      </form>
                    ) : (
                      <form action={reopenFeedbackAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="text-xs text-slate-400 hover:underline">
                          다시 열기
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
              {reports.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    해당하는 피드백이 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
