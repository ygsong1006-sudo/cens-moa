import Link from "next/link";
import Image from "next/image";
import { driverLogoutAction } from "@/app/driver/logout/actions";
import { FeedbackWidget } from "@/components/FeedbackWidget";
import { getEffectiveNav } from "@/lib/uiConfig";
import { driverNav } from "@/lib/nav";

export async function DriverShell({
  userName,
  currentPath,
  children,
}: {
  userName: string;
  currentPath: string;
  children: React.ReactNode;
}) {
  // 화면설정(/operator/ui-settings)에서 저장한 표시여부/순서/이름을 기본 탭 위에 덮어씀
  const effectiveNav = await getEffectiveNav("DRIVER", driverNav);
  const TABS = effectiveNav.flatMap((entry) => (entry.kind === "single" ? [entry] : entry.items));
  return (
    <div className="flex-1 flex justify-center bg-slate-200 min-h-screen">
      <div className="w-full max-w-md bg-brand-surface min-h-screen flex flex-col relative">
        <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
          <Image src="/centerstore-logo.png" alt="CENTER STORE" width={110} height={18} priority />
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>{userName}님</span>
            <form action={driverLogoutAction}>
              <button className="text-slate-400 hover:text-brand-red">로그아웃</button>
            </form>
          </div>
        </header>
        {/* min-h-0 필수 — flex-1 아이템은 기본적으로 min-height:auto라 콘텐츠가 길면 이 영역이
            줄어들지 않고 내용 높이만큼 늘어나버려서, 결국 페이지 전체가 스크롤되며 sticky 하단
            탭바가 콘텐츠 위에 그대로 겹쳐버림(예: 집화완료 확인 버튼을 탭바가 가리는 문제) */}
        <main className="flex-1 min-h-0 overflow-y-auto pb-16">{children}</main>
        <nav className="sticky bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex z-10">
          {TABS.map((t) => {
            const active = t.href === "/driver" ? currentPath === "/driver" : currentPath.startsWith(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`flex-1 text-center py-3 text-xs font-medium ${active ? "text-brand-navy" : "text-slate-400"}`}
              >
                {t.label}
              </Link>
            );
          })}
        </nav>
        <FeedbackWidget reporterRole="DRIVER" reporterName={userName} />
      </div>
    </div>
  );
}
