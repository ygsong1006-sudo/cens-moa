"use client";

import { useEffect, useRef, useState } from "react";

type Stop = { id: string; name: string; address: string; timeNote: string | null; lat: number; lng: number };

declare global {
  interface Window {
    kakao: {
      maps: {
        load: (cb: () => void) => void;
        LatLng: new (lat: number, lng: number) => unknown;
        LatLngBounds: new () => { extend: (pos: unknown) => void };
        Map: new (el: HTMLElement, opts: { center: unknown; level: number }) => { setBounds: (b: unknown) => void };
        Marker: new (opts: { position: unknown; map: unknown }) => unknown;
        InfoWindow: new (opts: { content: string }) => { open: (map: unknown, marker: unknown) => void };
        Polyline: new (opts: { map: unknown; path: unknown[]; strokeWeight: number; strokeColor: string; strokeOpacity: number }) => unknown;
        event: { addListener: (target: unknown, type: string, handler: () => void) => void };
      };
    };
  }
}

let kakaoSdkPromise: Promise<void> | null = null;

function loadKakaoSdk(): Promise<void> {
  if (kakaoSdkPromise) return kakaoSdkPromise;
  kakaoSdkPromise = new Promise((resolve, reject) => {
    if (window.kakao?.maps) {
      resolve();
      return;
    }
    const key = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;
    if (!key) {
      reject(new Error("NEXT_PUBLIC_KAKAO_JS_KEY가 설정되지 않았습니다."));
      return;
    }
    const script = document.createElement("script");
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${key}&autoload=false`;
    script.onload = () => window.kakao.maps.load(() => resolve());
    script.onerror = () => reject(new Error("카카오맵 SDK 로드에 실패했습니다."));
    document.head.appendChild(script);
  });
  return kakaoSdkPromise;
}

export default function PickupRouteMapInner({ stops }: { stops: Stop[] }) {
  const mapElRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadKakaoSdk()
      .then(() => {
        if (cancelled || !mapElRef.current) return;
        const kakao = window.kakao;
        const center = new kakao.maps.LatLng(stops[0].lat, stops[0].lng);
        const map = new kakao.maps.Map(mapElRef.current, { center, level: 8 });
        const bounds = new kakao.maps.LatLngBounds();
        const path: unknown[] = [];

        stops.forEach((s, i) => {
          const pos = new kakao.maps.LatLng(s.lat, s.lng);
          bounds.extend(pos);
          path.push(pos);
          const marker = new kakao.maps.Marker({ position: pos, map });
          const info = new kakao.maps.InfoWindow({
            content: `<div style="padding:6px 10px;font-size:12px;">${i + 1}. ${s.name}<br/>${s.address}</div>`,
          });
          kakao.maps.event.addListener(marker, "click", () => info.open(map, marker));
        });

        new kakao.maps.Polyline({ map, path, strokeWeight: 3, strokeColor: "#1B2A51", strokeOpacity: 0.8 });
        map.setBounds(bounds);
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message || "지도를 불러오지 못했습니다.");
      });
    return () => {
      cancelled = true;
    };
  }, [stops]);

  if (error) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-400" style={{ height: 260 }}>
        {error}
      </div>
    );
  }

  return <div ref={mapElRef} className="rounded-2xl overflow-hidden border border-slate-200" style={{ height: 260 }} />;
}
