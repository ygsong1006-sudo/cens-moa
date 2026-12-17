"use client";

import dynamic from "next/dynamic";

const PickupRouteMapInner = dynamic(() => import("./PickupRouteMapInner"), {
  ssr: false,
  loading: () => <div className="h-[260px] bg-slate-100 rounded-2xl animate-pulse" />,
});

type Stop = { id: string; name: string; address: string; timeNote: string | null; lat: number; lng: number };

export function PickupRouteMap({ stops }: { stops: Stop[] }) {
  return <PickupRouteMapInner stops={stops} />;
}
