import { getSession } from "@/lib/auth";
import { DriverShell } from "@/components/DriverShell";

// 배정되지 않은 고객사 URL로 직접 접근하는 등, /driver/* 하위 라우트에서 notFound()가 호출될 때
// Next.js 기본 영문 404 대신 뜨는 화면. 즐겨찾기/공유 링크/배정 변경 등으로 실제로 자주 발생할 수 있어
// 현장 기사가 당황하지 않도록 톤을 맞추고 메인으로 돌아갈 방법을 함께 제공함.
export default async function DriverNotFound() {
  const session = await getSession("DRIVER");

  const body = (
    <div className="flex-1 flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <p className="text-4xl">🚫</p>
      <p className="text-sm font-medium text-slate-700">페이지를 찾을 수 없습니다.</p>
      <p className="text-xs text-slate-400">
        배정이 없는 고객사이거나, 잘못된 주소로 접근하셨을 수 있습니다.
      </p>
      <a href="/driver" className="mt-2 text-sm bg-brand-navy hover:bg-brand-navy-dark text-white rounded-xl px-4 py-2">
        메인으로 돌아가기
      </a>
    </div>
  );

  if (!session) {
    return (
      <div className="flex-1 flex justify-center bg-slate-200 min-h-screen">
        <div className="w-full max-w-md bg-brand-surface min-h-screen flex flex-col">
          {body}
          <p className="text-center pb-8">
            <a href="/driver/login" className="text-xs text-brand-navy hover:underline">
              로그인 화면으로
            </a>
          </p>
        </div>
      </div>
    );
  }

  return (
    <DriverShell userName={session.name} currentPath="/driver">
      {body}
    </DriverShell>
  );
}
