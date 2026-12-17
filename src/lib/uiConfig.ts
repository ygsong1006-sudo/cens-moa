import { prisma } from "@/lib/prisma";
import type { NavEntry, NavLeaf } from "@/lib/nav";
import type { Role } from "@prisma/client";

// 그룹 메뉴 자체(하위 항목 묶음)를 켜고/끄고/이름바꾸기 하려면 href가 없어서 별도 키가 필요함 —
// "group:정산관리"처럼 라벨을 그대로 키로 씀(라벨이 바뀌면 이 화면에서 다시 설정해줘야 함)
export function groupKey(label: string) {
  return `group:${label}`;
}

type OverrideRow = { itemKey: string; visible: boolean; order: number | null; label: string | null };

function applyOverride<T extends { visible: boolean; order: number; label: string }>(
  base: T,
  override: OverrideRow | undefined
): T {
  if (!override) return base;
  return {
    ...base,
    visible: override.visible,
    order: override.order ?? base.order,
    label: override.label ?? base.label,
  };
}

// nav.ts의 정적 메뉴 배열 위에 운영자가 설정한 표시여부/순서/이름을 덮어씀 — 아무 설정도 없으면
// 지금까지와 완전히 동일한 메뉴가 그대로 나옴(기본값 = 코드 그대로)
export async function getEffectiveNav(role: Role, staticNav: NavEntry[]): Promise<NavEntry[]> {
  const overrides = await prisma.navItemOverride.findMany({ where: { role } });
  const byKey = new Map(overrides.map((o) => [o.itemKey, o]));

  const resolved = staticNav.map((entry, i) => {
    if (entry.kind === "single") {
      const base = { visible: true, order: i, label: entry.label };
      const applied = applyOverride(base, byKey.get(entry.href));
      return { kind: "single" as const, href: entry.href, label: applied.label, visible: applied.visible, order: applied.order };
    }
    const base = { visible: true, order: i, label: entry.label };
    const applied = applyOverride(base, byKey.get(groupKey(entry.label)));
    const items = entry.items
      .map((item, j) => {
        const itemBase = { visible: true, order: j, label: item.label };
        const itemApplied = applyOverride(itemBase, byKey.get(item.href));
        return { href: item.href, label: itemApplied.label, visible: itemApplied.visible, order: itemApplied.order };
      })
      .filter((item) => item.visible)
      .sort((a, b) => a.order - b.order);
    return { kind: "group" as const, label: applied.label, visible: applied.visible && items.length > 0, order: applied.order, items };
  });

  return resolved
    .filter((e) => e.visible)
    .sort((a, b) => a.order - b.order)
    .map((e): NavEntry => (e.kind === "single" ? { kind: "single", href: e.href, label: e.label } : { kind: "group", label: e.label, items: e.items as NavLeaf[] }));
}

// 화면설정(/operator/ui-settings)에서 메뉴 항목을 나열/편집하기 위한 평탄화된 형태 —
// 실제 저장된 값이 아니라 "기본값 + 저장된 값"을 합친 현재 상태를 보여줌
export type NavRowForEdit = { itemKey: string; label: string; defaultLabel: string; visible: boolean; order: number; isGroupHeader: boolean };

export async function getNavRowsForEdit(role: Role, staticNav: NavEntry[]): Promise<NavRowForEdit[]> {
  const overrides = await prisma.navItemOverride.findMany({ where: { role } });
  const byKey = new Map(overrides.map((o) => [o.itemKey, o]));
  const rows: NavRowForEdit[] = [];

  staticNav.forEach((entry, i) => {
    if (entry.kind === "single") {
      const o = byKey.get(entry.href);
      rows.push({ itemKey: entry.href, label: o?.label ?? entry.label, defaultLabel: entry.label, visible: o?.visible ?? true, order: o?.order ?? i, isGroupHeader: false });
      return;
    }
    const gKey = groupKey(entry.label);
    const go = byKey.get(gKey);
    rows.push({ itemKey: gKey, label: go?.label ?? entry.label, defaultLabel: entry.label, visible: go?.visible ?? true, order: go?.order ?? i, isGroupHeader: true });
    entry.items.forEach((item, j) => {
      const o = byKey.get(item.href);
      rows.push({ itemKey: item.href, label: o?.label ?? item.label, defaultLabel: item.label, visible: o?.visible ?? true, order: o?.order ?? j, isGroupHeader: false });
    });
  });
  return rows;
}
