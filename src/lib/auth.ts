import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const secret = new TextEncoder().encode(
  process.env.SESSION_SECRET ?? "dev-secret-change-in-production"
);

export type Role = "OPERATOR" | "CLIENT" | "DRIVER" | "SUPER_ADMIN";

// 로그인 폼이 어느 앱(쿠키 슬롯)에 세션을 심을지 — SUPER_ADMIN도 이 세 슬롯 중 하나를 골라 로그인함
export type AppSlot = "OPERATOR" | "CLIENT" | "DRIVER";

export type SessionPayload = {
  userId: string;
  role: Role;
  clientId?: string | null;
  name: string;
  mustChangePassword?: boolean;
  // "고객 화면 보기"로 발급된 열람 세션일 때만 설정됨(원래 운영자 userId) — role은 그대로 CLIENT라
  // 다른 앱(OPERATOR/DRIVER) 쿠키 슬롯에 이 토큰을 옮겨 심어도 통과되지 않음(SUPER_ADMIN 전역 우회를 쓰지 않음)
  impersonatedByOperatorId?: string | null;
};

// 앱별로 별도 쿠키를 사용 — 같은 브라우저에서 고객용/기사용/운영용 세 세션을 동시에 열어도
// 서로의 로그인을 끊지 않도록 하기 위함 (세 시스템을 나란히 켜놓고 확인할 일이 많음)
const COOKIE_NAMES: Record<AppSlot, string> = {
  OPERATOR: "moa_session_operator",
  CLIENT: "moa_session_client",
  DRIVER: "moa_session_driver",
};

export async function createSession(payload: SessionPayload, appSlot: AppSlot, opts?: { maxAgeSeconds?: number }) {
  const maxAgeSeconds = opts?.maxAgeSeconds ?? 60 * 60 * 24 * 7; // 기본 7일

  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + maxAgeSeconds)
    .sign(secret);

  const store = await cookies();
  store.set(COOKIE_NAMES[appSlot], token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  });
}

export async function destroySession(appSlot: AppSlot) {
  const store = await cookies();
  store.delete(COOKIE_NAMES[appSlot]);
}

export async function getSession(appSlot: AppSlot): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAMES[appSlot])?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

// 역할을 모르는 상태에서 로그인 여부만 확인해야 하는 화면(루트 페이지, 비밀번호 변경 화면)용 —
// 세 쿠키 중 유효한 첫 번째 세션을 반환 (우선순위: 운영사 > 고객사 > 기사)
export async function getAnySession(): Promise<SessionPayload | null> {
  const found = await getAnySessionWithSlot();
  return found?.session ?? null;
}

// 위와 같으나, 세션을 어느 쿠키 슬롯에서 찾았는지도 함께 반환 (비밀번호 변경 후 같은 슬롯에 재저장할 때 필요)
export async function getAnySessionWithSlot(): Promise<{ session: SessionPayload; slot: AppSlot } | null> {
  for (const slot of ["OPERATOR", "CLIENT", "DRIVER"] as AppSlot[]) {
    const session = await getSession(slot);
    if (session) return { session, slot };
  }
  return null;
}

// "/change-password?role=" 쿼리값을 실제 쿠키 슬롯으로 변환
export function roleParamToSlot(role: string | undefined): AppSlot | null {
  if (role === "operator") return "OPERATOR";
  if (role === "client") return "CLIENT";
  if (role === "driver") return "DRIVER";
  return null;
}

// 비밀번호 변경 화면 전용 — 세 슬롯이 동시에 로그인돼 있어도(운영자 콘솔을 켜둔 채 신규 기사를
// 온보딩하는 경우 등) 엉뚱한 계정의 비밀번호가 바뀌지 않도록, 반드시 role 파라미터로 지목된
// 슬롯의 세션만 사용함. role이 없거나 그 슬롯에 세션이 없으면(예: 옛 링크를 통한 접근) 기존
// 방식(첫 번째로 발견되는 세션)으로 안전하게 폴백함.
export async function getSessionForPasswordChange(
  role: string | undefined
): Promise<{ session: SessionPayload; slot: AppSlot } | null> {
  const slot = roleParamToSlot(role);
  if (slot) {
    const session = await getSession(slot);
    if (session) return { session, slot };
  }
  return getAnySessionWithSlot();
}
