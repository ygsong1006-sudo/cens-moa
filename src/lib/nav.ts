export type NavLeaf = { href: string; label: string };
export type NavEntry =
  | ({ kind: "single" } & NavLeaf)
  | { kind: "group"; label: string; items: NavLeaf[] };

export const clientNav: NavEntry[] = [
  {
    kind: "group",
    label: "주문관리",
    items: [
      { href: "/client/orders/new", label: "주문등록" },
      { href: "/client/orders/status", label: "주문현황" },
    ],
  },
  {
    kind: "group",
    label: "정산관리",
    items: [
      { href: "/client/settlement", label: "정산예정금액" },
      { href: "/client/settlement/statements", label: "정산서 관리" },
    ],
  },
  {
    kind: "group",
    label: "고객정보",
    items: [
      { href: "/client/info/pickup", label: "집화지 정보" },
      { href: "/client/info/price", label: "계약판가" },
      { href: "/client/info/senders", label: "발송인 관리" },
      { href: "/client/info/account", label: "계정관리" },
    ],
  },
];

export const operatorNav: NavEntry[] = [
  { kind: "single", href: "/operator/dashboard", label: "Dashboard" },
  {
    kind: "group",
    label: "주문관리",
    items: [
      { href: "/operator/orders", label: "주문처리" },
      { href: "/operator/orders/status", label: "주문현황" },
    ],
  },
  { kind: "single", href: "/operator/settlements", label: "정산관리" },
  {
    kind: "group",
    label: "기준정보",
    items: [
      { href: "/operator/clients", label: "고객관리" },
      { href: "/operator/drivers", label: "수거기사관리" },
      { href: "/operator/accounts", label: "계정관리" },
      { href: "/operator/invoice-ranges", label: "운송장대역관리" },
      { href: "/operator/feedback", label: "피드백함" },
      { href: "/operator/ui-settings", label: "화면설정" },
    ],
  },
];

export const driverNav: NavEntry[] = [
  { kind: "single", href: "/driver", label: "메인" },
  { kind: "single", href: "/driver/route", label: "집화경로" },
  { kind: "single", href: "/driver/history", label: "집화현황" },
  { kind: "single", href: "/driver/settings", label: "내정보" },
];
