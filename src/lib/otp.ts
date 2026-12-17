import { SignJWT, jwtVerify } from "jose";

const secret = new TextEncoder().encode(
  (process.env.SESSION_SECRET ?? "dev-secret-change-in-production") + ":otp"
);

// 서버가 인증번호를 생성 + 서명해서 토큰으로 클라이언트에 내려주고, 최종 제출 시 그 토큰+입력값을 서버가 재검증한다.
// 실제 SMS 발송 연동 전까지는 화면에 인증번호를 그대로 표시하는 테스트 모드이지만,
// "클라이언트가 보낸 인증완료 플래그를 그대로 믿는" 취약점은 이 서버측 검증으로 막는다.
export async function issueOtpToken(phone: string): Promise<{ code: string; token: string }> {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const token = await new SignJWT({ phone, code })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(secret);
  return { code, token };
}

export async function verifyOtpToken(token: string, phone: string, code: string): Promise<boolean> {
  if (!token || !code) return false;
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload.phone === phone && payload.code === code;
  } catch {
    return false;
  }
}
