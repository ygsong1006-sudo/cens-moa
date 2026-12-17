import { requireOperator } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { operatorNav } from "@/lib/nav";
import { roleLabel, userStatusLabel, formatDateTime } from "@/lib/labels";
import { isEmergencyLoginId } from "@/lib/protectedAccounts";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { SubmitButton } from "@/components/SubmitButton";
import { ErrorBanner } from "@/components/ErrorBanner";
import { LoginIdField } from "@/components/LoginIdField";
import { isFeatureEnabled } from "@/lib/featureFlags";
import { approveAccountAction, rejectAccountAction, resetAccountPasswordAction, createAccountAction, changeAccountRoleAction } from "./actions";

export default async function OperatorAccountsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; role?: string; clientId?: string; issuedFor?: string; issuedPw?: string; error?: string }>;
}) {
  const session = await requireOperator();
  const isSuperAdmin = session.role === "SUPER_ADMIN";
  const { status, role, clientId, issuedFor, issuedPw, error } = await searchParams;
  const statusFilter = status ?? "all";

  const clients = await prisma.clientCompany.findMany({ orderBy: { name: "asc" } });
  const instantIssueEnabled = await isFeatureEnabled("operator.accounts.instantIssue");

  const users = await prisma.user.findMany({
    where: {
      ...(statusFilter === "approved" ? { status: "ACTIVE" } : {}),
      ...(statusFilter === "pending" ? { status: { in: ["PENDING", "REJECTED", "INACTIVE"] } } : {}),
      ...(role ? { role: role as never } : {}),
      ...(clientId ? { clientId } : {}),
    },
    include: { client: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AppShell role="운영자" orgName={session.orgName} userName={session.name} navItems={operatorNav} currentPath="/operator/accounts">
      <PageHeader title="기준정보 - 계정관리" breadcrumb="기준정보 > 계정관리" />
      <div className="p-8 space-y-6">
        <ErrorBanner message={error} />
        {issuedFor && issuedPw && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <p className="text-sm text-amber-900">
              <strong>{issuedFor}</strong> 계정 초기 비밀번호: <span className="font-mono text-base">{issuedPw}</span>
              <span className="text-xs text-amber-700 ml-2">(해당 계정에 직접 전달해 주세요. 최초 로그인 시 변경이 요구됩니다.)</span>
            </p>
          </div>
        )}

        {instantIssueEnabled && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-sm font-medium text-slate-700 mb-3">계정 즉시 발급</p>
          <form action={createAccountAction} className="grid grid-cols-2 md:grid-cols-6 gap-3 items-end">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">계정구조</label>
              <select name="role" required className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm">
                <option value="CLIENT">고객사</option>
                <option value="OPERATOR">관리자</option>
                <option value="DRIVER">수거기사</option>
                {isSuperAdmin && <option value="SUPER_ADMIN">슈퍼관리자</option>}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">소속 고객사(고객사만)</label>
              <select name="clientId" className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm">
                <option value="">-</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <input name="name" required placeholder="성명" className="rounded-lg border border-slate-300 px-2 py-2 text-sm" />
            <LoginIdField className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm" />
            <input name="phone" placeholder="전화번호" className="rounded-lg border border-slate-300 px-2 py-2 text-sm" />
            <input name="email" type="email" placeholder="이메일(초기비밀번호 발송)" className="rounded-lg border border-slate-300 px-2 py-2 text-sm" />
            <input name="vehicleNo" placeholder="차량번호(기사만)" className="rounded-lg border border-slate-300 px-2 py-2 text-sm" />
            <button type="submit" className="bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg py-2 text-sm font-medium col-span-2 md:col-span-1">
              발급
            </button>
          </form>
        </div>
        )}

        <form className="bg-white rounded-2xl border border-slate-200 p-4 flex items-end gap-4 flex-wrap">
          <div className="flex items-center gap-3 text-sm">
            <label className="flex items-center gap-1">
              <input type="radio" name="status" value="all" defaultChecked={statusFilter === "all"} /> 전체
            </label>
            <label className="flex items-center gap-1">
              <input type="radio" name="status" value="approved" defaultChecked={statusFilter === "approved"} /> 승인
            </label>
            <label className="flex items-center gap-1">
              <input type="radio" name="status" value="pending" defaultChecked={statusFilter === "pending"} /> 미승인
            </label>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">계정구조</label>
            <select name="role" defaultValue={role ?? ""} className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm">
              <option value="">전체</option>
              <option value="CLIENT">고객사</option>
              <option value="OPERATOR">관리자</option>
              <option value="DRIVER">수거기사</option>
              <option value="SUPER_ADMIN">슈퍼관리자</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">고객사</label>
            <select name="clientId" defaultValue={clientId ?? ""} className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm">
              <option value="">전체</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <button className="text-sm bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-4 py-2">조회</button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs">
                <tr>
                  <th className="px-3 py-2 text-left">계정구조</th>
                  <th className="px-3 py-2 text-left">고객사/담당자</th>
                  <th className="px-3 py-2 text-left">아이디</th>
                  <th className="px-3 py-2 text-left">상태</th>
                  <th className="px-3 py-2 text-left">개인정보 동의</th>
                  <th className="px-3 py-2 text-left">최근로그인</th>
                  <th className="px-3 py-2 text-left">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-3 py-2">{roleLabel[u.role]}</td>
                    <td className="px-3 py-2">
                      {u.client ? `${u.client.name} / ` : u.companyName ? `${u.companyName}(신규회사) / ` : ""}
                      {u.name} {u.phone && <span className="text-xs text-slate-400">({u.phone})</span>}
                      {u.email && <span className="text-xs text-slate-400 ml-1">{u.email}</span>}
                      {(u.businessNo || u.pickupAddress || u.attachmentUrl) && (
                        <div className="mt-0.5 text-[11px] text-slate-400 space-x-2">
                          {u.businessNo && <span>사업자번호: {u.businessNo}</span>}
                          {u.pickupAddress && <span>집화지: {u.pickupAddress}</span>}
                          {u.attachmentUrl && (
                            <a href={u.attachmentUrl} target="_blank" rel="noreferrer" className="text-brand-navy hover:underline">
                              사업자등록증 보기
                            </a>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 font-mono">{u.loginId}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          u.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700"
                            : u.status === "REJECTED"
                            ? "bg-red-50 text-red-700"
                            : u.status === "INACTIVE"
                            ? "bg-slate-200 text-slate-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {userStatusLabel[u.status]}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${u.privacyConsent ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                        {u.privacyConsent ? "동의" : "미동의"}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-xs">{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "-"}</td>
                    <td className="px-3 py-2">
                      {isEmergencyLoginId(u.loginId) ? (
                        <span className="text-xs text-slate-400">비상계정(변경불가)</span>
                      ) : (
                      <div className="flex items-center gap-2">
                        {u.status === "PENDING" && (
                          <>
                            <form action={approveAccountAction}>
                              <input type="hidden" name="userId" value={u.id} />
                              <button type="submit" className="text-xs bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-2 py-1">
                                승인
                              </button>
                            </form>
                            <form action={rejectAccountAction}>
                              <input type="hidden" name="userId" value={u.id} />
                              <button type="submit" className="text-xs bg-white border border-slate-300 hover:bg-slate-50 text-slate-600 rounded-lg px-2 py-1">
                                거부
                              </button>
                            </form>
                          </>
                        )}
                        {u.status === "ACTIVE" && (
                          <>
                            <form action={resetAccountPasswordAction}>
                              <input type="hidden" name="userId" value={u.id} />
                              <button type="submit" className="text-xs text-brand-navy hover:underline">
                                비밀번호 초기화
                              </button>
                            </form>
                            <form action={rejectAccountAction}>
                              <input type="hidden" name="userId" value={u.id} />
                              <ConfirmSubmitButton confirmMessage={`${u.name}(${u.loginId}) 계정을 비활성화하시겠습니까?`} className="text-xs text-brand-red hover:underline">
                                계정비활성화
                              </ConfirmSubmitButton>
                            </form>
                          </>
                        )}
                        {(u.status === "REJECTED" || u.status === "INACTIVE") && (
                          <form action={approveAccountAction}>
                            <input type="hidden" name="userId" value={u.id} />
                            <button type="submit" className="text-xs bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-2 py-1">
                              재승인
                            </button>
                          </form>
                        )}
                      </div>
                      )}
                      {!isEmergencyLoginId(u.loginId) && isSuperAdmin && u.id !== session.userId && (
                        <details className="mt-1">
                          <summary className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer">등급변경</summary>
                          <form action={changeAccountRoleAction} className="mt-1 flex items-center gap-1">
                            <input type="hidden" name="userId" value={u.id} />
                            <select name="newRole" defaultValue={u.role} className="rounded-lg border border-slate-300 px-1.5 py-1 text-xs">
                              <option value="CLIENT">고객사</option>
                              <option value="OPERATOR">관리자</option>
                              <option value="DRIVER">수거기사</option>
                              <option value="SUPER_ADMIN">슈퍼관리자</option>
                            </select>
                            <select name="clientId" defaultValue={u.clientId ?? ""} className="rounded-lg border border-slate-300 px-1.5 py-1 text-xs">
                              <option value="">소속 고객사(고객사만)</option>
                              {clients.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                            <SubmitButton className="text-xs bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-2 py-1" pendingText="변경중">
                              변경
                            </SubmitButton>
                          </form>
                        </details>
                      )}
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      조건에 맞는 계정이 없습니다.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        <p className="text-xs text-slate-400">* 비밀번호는 암호화 저장되어 화면에 노출되지 않으며, 초기화 시에만 새 임시 비밀번호가 발급됩니다.</p>
      </div>
    </AppShell>
  );
}
