import { requireOperator } from "@/lib/guard";
import { AppShell, PageHeader } from "@/components/AppShell";
import { operatorNav, clientNav, driverNav } from "@/lib/nav";
import { getNavRowsForEdit, type NavRowForEdit } from "@/lib/uiConfig";
import { FEATURE_REGISTRY, getFeatureFlags } from "@/lib/featureFlags";
import { SubmitButton } from "@/components/SubmitButton";
import { saveNavOverridesAction, saveFeatureFlagsAction } from "./actions";

function NavSection({ title, role, rows }: { title: string; role: string; rows: NavRowForEdit[] }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-3 border-b border-slate-100">
        <p className="text-sm font-medium text-slate-700">{title}</p>
      </div>
      <form action={saveNavOverridesAction} className="p-5">
        <input type="hidden" name="role" value={role} />
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs">
            <tr>
              <th className="px-3 py-2 text-left w-16">표시</th>
              <th className="px-3 py-2 text-left w-20">순서</th>
              <th className="px-3 py-2 text-left">이름</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.itemKey}>
                <td className="px-3 py-2">
                  <input type="hidden" name="itemKey" value={r.itemKey} />
                  <input type="checkbox" name={`visible__${r.itemKey}`} value="1" defaultChecked={r.visible} />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    name={`order__${r.itemKey}`}
                    defaultValue={r.order}
                    className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-sm"
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="text"
                    name={`label__${r.itemKey}`}
                    defaultValue={r.label !== r.defaultLabel ? r.label : ""}
                    placeholder={r.defaultLabel}
                    className={`w-full rounded-lg border border-slate-300 px-2 py-1 text-sm ${r.isGroupHeader ? "font-semibold" : "ml-3"}`}
                    style={{ maxWidth: 280 }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-4">
          <SubmitButton pendingText="저장 중..." className="text-sm bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-4 py-2">
            저장
          </SubmitButton>
        </div>
      </form>
    </div>
  );
}

export default async function OperatorUiSettingsPage() {
  const session = await requireOperator();

  const [clientRows, operatorRows, driverRows, featureFlags] = await Promise.all([
    getNavRowsForEdit("CLIENT", clientNav),
    getNavRowsForEdit("OPERATOR", operatorNav),
    getNavRowsForEdit("DRIVER", driverNav),
    getFeatureFlags(FEATURE_REGISTRY.map((f) => f.key)),
  ]);

  const featuresByScreen = new Map<string, typeof FEATURE_REGISTRY[number][]>();
  for (const f of FEATURE_REGISTRY) {
    if (!featuresByScreen.has(f.screen)) featuresByScreen.set(f.screen, []);
    featuresByScreen.get(f.screen)!.push(f);
  }

  return (
    <AppShell role="운영자" orgName={session.orgName} userName={session.name} navItems={operatorNav} currentPath="/operator/ui-settings">
      <PageHeader title="화면설정" breadcrumb="기준정보 > 화면설정" />
      <div className="p-8 space-y-6">
        <p className="text-xs text-slate-400">
          코드를 고치지 않고도 좌측 메뉴 항목의 표시여부·순서·이름을 바꾸거나, 화면 곳곳의 부가 버튼을 껐다 켤 수 있습니다.
          이름칸을 비워두면 원래 이름이 그대로 쓰입니다. 순서는 작은 숫자가 위로 올라갑니다.
        </p>

        <NavSection title="고객사 메뉴" role="CLIENT" rows={clientRows} />
        <NavSection title="운영자 메뉴" role="OPERATOR" rows={operatorRows} />
        <NavSection title="수거기사 탭" role="DRIVER" rows={driverRows} />

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100">
            <p className="text-sm font-medium text-slate-700">화면별 버튼/기능</p>
          </div>
          <form action={saveFeatureFlagsAction} className="p-5 space-y-5">
            {[...featuresByScreen.entries()].map(([screen, features]) => (
              <div key={screen}>
                <p className="text-xs font-semibold text-slate-500 mb-2">{screen}</p>
                <div className="space-y-1.5">
                  {features.map((f) => (
                    <label key={f.key} className="flex items-center gap-2 text-sm text-slate-700">
                      <input type="hidden" name="featureKey" value={f.key} />
                      <input type="checkbox" name={`enabled__${f.key}`} value="1" defaultChecked={featureFlags[f.key]} />
                      {f.label}
                    </label>
                  ))}
                </div>
              </div>
            ))}
            <SubmitButton pendingText="저장 중..." className="text-sm bg-brand-navy hover:bg-brand-navy-dark text-white rounded-lg px-4 py-2">
              저장
            </SubmitButton>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
