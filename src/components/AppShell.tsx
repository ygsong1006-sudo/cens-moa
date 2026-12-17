import Link from "next/link";
import Image from "next/image";
import { logoutAction } from "@/app/logout/actions";
import { FeedbackWidget } from "@/components/FeedbackWidget";
import { getEffectiveNav } from "@/lib/uiConfig";
import type { NavEntry } from "@/lib/nav";

export async function AppShell({
  role,
  orgName,
  userName,
  navItems: staticNavItems,
  currentPath,
  children,
}: {
  role: "고객사" | "운영자";
  orgName: string;
  userName: string;
  navItems: NavEntry[];
  currentPath: string;
  children: React.ReactNode;
}) {
  // 화면설정(/operator/ui-settings)에서 저장한 표시여부/순서/이름을 기본 메뉴 위에 덮어씀 —
  // 아무 설정도 없으면 staticNavItems 그대로 나옴
  const navItems = await getEffectiveNav(role === "고객사" ? "CLIENT" : "OPERATOR", staticNavItems);

  // 사이드바 항목 중 currentPath와 매칭되는 것이 여러 개일 수 있음(예: /operator/orders와
  // /operator/orders/status는 둘 다 접두어로 매칭됨) — 이 경우 가장 구체적인(긴) href 하나만
  // 활성화해서 두 메뉴가 동시에 하이라이트되는 것을 막음. 상세페이지(/operator/drivers/[id])처럼
  // 진짜 하위 경로인 경우는 부모 메뉴가 그대로 활성화 유지됨.
  const allHrefs = navItems.flatMap((entry) => (entry.kind === "single" ? [entry.href] : entry.items.map((i) => i.href)));
  function isActive(href: string) {
    if (!currentPath.startsWith(href)) return false;
    return !allHrefs.some((other) => other !== href && other.length > href.length && currentPath.startsWith(other));
  }

  return (
    <div className="flex-1 flex min-h-screen">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="px-5 py-5 border-b border-slate-100">
          <Image src="/centerstore-logo.png" alt="CENTER STORE" width={140} height={23} priority />
          <p className="text-xs text-slate-400 mt-1.5">CENS-택배모아</p>
        </div>
        <div className="px-5 pt-4 pb-3 border-b border-slate-100">
          <p className="text-sm font-bold text-slate-800 truncate">{orgName}</p>
          <p className="text-[11px] text-slate-400">{role}</p>
        </div>
        <nav className="flex-1 px-3 pt-3 space-y-4">
          {navItems.map((entry) => {
            if (entry.kind === "single") {
              const active = isActive(entry.href);
              return (
                <Link
                  key={entry.href}
                  href={entry.href}
                  className={`block rounded-xl px-3 py-2 text-[15px] font-semibold transition ${
                    active ? "bg-brand-navy/8 text-brand-navy" : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {entry.label}
                </Link>
              );
            }
            return (
              <div key={entry.label}>
                <p className="px-3 pb-1 text-[15px] font-semibold text-slate-700">{entry.label}</p>
                <div className="space-y-0.5">
                  {entry.items.map((item) => {
                    const active = isActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`block rounded-xl px-3 py-1.5 ml-2 text-sm transition ${
                          active ? "bg-brand-navy/8 text-brand-navy font-medium" : "text-slate-500 hover:bg-slate-50"
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
        <div className="px-3 py-4 border-t border-slate-100">
          <p className="px-2 text-xs text-slate-400 mb-2">{userName}님</p>
          <form action={logoutAction}>
            <input type="hidden" name="slot" value={role === "고객사" ? "CLIENT" : "OPERATOR"} />
            <button className="w-full text-left px-2 py-1.5 text-sm text-slate-500 hover:text-brand-red rounded-xl hover:bg-brand-red/5 transition">
              로그아웃
            </button>
          </form>
        </div>
      </aside>
      <main className="flex-1 bg-brand-surface overflow-x-auto">
        <div className="min-w-[900px]">{children}</div>
      </main>
      <FeedbackWidget reporterRole={role === "고객사" ? "CLIENT" : "OPERATOR"} reporterName={userName} />
    </div>
  );
}

export function PageHeader({
  title,
  breadcrumb,
}: {
  title: string;
  breadcrumb?: string;
}) {
  return (
    <div className="bg-white border-b border-slate-200 px-8 py-5">
      {breadcrumb && (
        <p className="text-xs text-slate-400 mb-1">{breadcrumb}</p>
      )}
      <h1 className="text-xl font-bold text-brand-navy">{title}</h1>
    </div>
  );
}
