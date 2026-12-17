"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { issueOtpToken, verifyOtpToken } from "@/lib/otp";
import { normalizePhone } from "@/lib/phone";

export type OtpRequestState = { token: string; code: string };

// 서버가 인증번호를 생성/서명해서 내려줌 — 화면 표시(테스트 시뮬레이션)는 그대로 유지하되,
// 최종 가입 시 클라이언트가 보낸 phoneVerified 플래그가 아니라 이 토큰을 서버가 재검증한다.
export async function requestOtpAction(_prev: OtpRequestState, formData: FormData): Promise<OtpRequestState> {
  const phone = String(formData.get("phone") ?? "").trim();
  if (!phone) return { token: "", code: "" };
  const { code, token } = await issueOtpToken(phone);
  return { token, code };
}

export async function driverSignupAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const loginId = String(formData.get("loginId") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const vehicleNo = String(formData.get("vehicleNo") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const privacyConsent = String(formData.get("privacyConsent") ?? "") === "1";
  const otpToken = String(formData.get("otpToken") ?? "");
  const otpCode = String(formData.get("otpCode") ?? "");

  if (!name || !loginId || !phone || !vehicleNo || !address || !email) {
    redirect("/driver/signup?error=invalid");
  }
  if (!privacyConsent) {
    redirect("/driver/signup?error=privacy");
  }

  const phoneVerified = await verifyOtpToken(otpToken, phone, otpCode);
  if (!phoneVerified) {
    redirect("/driver/signup?error=phone");
  }

  const existing = await prisma.user.findUnique({ where: { loginId } });
  if (existing) {
    redirect("/driver/signup?error=duplicate");
  }

  const tempPasswordHash = await bcrypt.hash(crypto.randomUUID(), 10);

  await prisma.user.create({
    data: {
      loginId,
      name,
      phone: normalizePhone(phone),
      vehicleNo,
      address,
      email,
      privacyConsent,
      phoneVerified: true,
      passwordHash: tempPasswordHash,
      role: "DRIVER",
      status: "PENDING",
      mustChangePassword: true,
    },
  });

  redirect("/driver/signup?success=1");
}
