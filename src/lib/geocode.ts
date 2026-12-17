import { prisma } from "@/lib/prisma";

// 카카오 로컬 API(주소 검색) — 서버 사이드에서만 호출 (REST API 키 사용)
export async function geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
  const restKey = process.env.KAKAO_REST_API_KEY;
  if (!restKey) return null;

  try {
    const url = `https://dapi.kakao.com/v2/local/search/address.json?query=${encodeURIComponent(address)}`;
    const res = await fetch(url, { headers: { Authorization: `KakaoAK ${restKey}` } });
    if (!res.ok) return null;
    const data = (await res.json()) as { documents: { x: string; y: string }[] };
    if (!data.documents || data.documents.length === 0) return null;
    return { lat: parseFloat(data.documents[0].y), lng: parseFloat(data.documents[0].x) };
  } catch {
    return null;
  }
}

// PickupLocation(집화지)용 좌표 캐시 조회 — 한 고객사가 여러 집화지를 가질 수 있으므로 좌표도 집화지별로 캐시함
export async function ensurePickupLocationCoords(location: {
  id: string;
  address: string;
  lat: number | null;
  lng: number | null;
}): Promise<{ lat: number; lng: number } | null> {
  if (location.lat != null && location.lng != null) {
    return { lat: location.lat, lng: location.lng };
  }
  if (!location.address) return null;

  const coords = await geocodeAddress(location.address);
  if (!coords) return null;

  await prisma.pickupLocation.update({
    where: { id: location.id },
    data: { lat: coords.lat, lng: coords.lng },
  });
  return coords;
}
