import { requireClient } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { AppShell, PageHeader } from "@/components/AppShell";
import { clientNav } from "@/lib/nav";
import { sizeLabel, formatWon } from "@/lib/labels";
import type { SizeCode } from "@prisma/client";

const SIZES: SizeCode[] = ["XS", "S", "M", "L1", "L2", "IRREGULAR"];

export default async function ClientPriceInfoPage() {
  const session = await requireClient();
  const priceRows = await prisma.sizePriceTable.findMany({ where: { clientId: session.clientId! } });
  const priceMap = Object.fromEntries(priceRows.map((r) => [r.sizeCode, r.basePrice]));

  return (
    <AppShell role="고객사" orgName={session.orgName} userName={session.name} navItems={clientNav} currentPath="/client/info/price">
      <PageHeader title="계약판가" breadcrumb="고객정보 > 계약판가" />
      <div className="p-8 space-y-4 max-w-3xl">
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                {SIZES.map((s) => (
                  <th key={s} className="px-4 py-3 text-center">{sizeLabel[s]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {SIZES.map((s) => (
                  <td key={s} className="px-4 py-4 text-center font-semibold text-brand-navy">
                    {priceMap[s] != null ? formatWon(priceMap[s]) : "-"}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-400">계약판가는 센터스토어 영업담당자와 협의하여 변경해주세요. (VAT 별도)</p>
      </div>
    </AppShell>
  );
}
