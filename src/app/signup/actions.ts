"use server";

import bcrypt from "bcryptjs";
import path from "path";
import { unlink } from "fs/promises";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { saveUploadedFile } from "@/lib/upload";
import { normalizePhone } from "@/lib/phone";

const MAX_ACCOUNTS_PER_COMPANY = 5;

function fail(message: string): never {
  redirect(`/signup?error=${encodeURIComponent(message)}`);
}

export async function signupAction(formData: FormData) {
  const applyAs = String(formData.get("applyAs") ?? ""); // "operator" | "client"
  const name = String(formData.get("name") ?? "").trim();
  const loginId = String(formData.get("loginId") ?? "").trim();
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  const email = String(formData.get("email") ?? "").trim();
  const privacyConsent = String(formData.get("privacyConsent") ?? "") === "1";

  if (!name || !loginId || !email || (applyAs !== "operator" && applyAs !== "client")) {
    fail("모든 필수 항목을 입력해 주세요.");
  }
  if (!privacyConsent) {
    fail("개인정보 수집·이용에 동의해 주세요.");
  }

  const existing = await prisma.user.findUnique({ where: { loginId } });
  if (existing) {
    redirect("/signup?error=duplicate");
  }

  const tempPasswordHash = await bcrypt.hash(crypto.randomUUID(), 10);

  if (applyAs === "operator") {
    // 운영자(센터스토어 내부 직원) 신청 — 소속 회사는 센터스토어로 고정, 고객사 전용 증빙 불필요
    await prisma.user.create({
      data: {
        loginId,
        name,
        phone,
        email,
        privacyConsent,
        passwordHash: tempPasswordHash,
        role: "OPERATOR",
        status: "PENDING",
        mustChangePassword: true,
      },
    });
    redirect("/signup?success=1");
  }

  // 고객사 신청 — 이 시점에는 아직 실제 ClientCompany(clientId)를 연결하지 않음. 같은 사업자번호로
  // 이미 승인된 회사가 있으면 승인 시 거기로 합류되고, 없으면 승인 시 새 회사가 만들어짐.
  const companyName = String(formData.get("companyName") ?? "").trim();
  const businessNo = String(formData.get("businessNo") ?? "").trim();
  const pickupAddress = String(formData.get("pickupAddress") ?? "").trim();
  const pickupZipcode = String(formData.get("pickupZipcode") ?? "").trim();
  const file = formData.get("attachment") as File | null;

  if (!companyName || !businessNo || !pickupAddress) {
    fail("모든 필수 항목을 입력해 주세요.");
  }
  if (!file || file.size === 0) {
    fail("사업자등록증 사본을 첨부해 주세요.");
  }

  // 계정 5개 제한은 사업자번호(회사) 기준 — 사업자번호는 실제 회사마다 유니크하므로, 아직 승인 전이라
  // clientId가 없는 신청 건까지 포함해 같은 회사 소속 인원수를 정확히 셀 수 있음
  const accountCount = await prisma.user.count({
    where: { role: "CLIENT", status: { in: ["PENDING", "ACTIVE"] }, businessNo },
  });
  if (accountCount >= MAX_ACCOUNTS_PER_COMPANY) {
    fail("해당 회사는 계정 최대 5개(신청중 포함)를 초과했습니다.");
  }

  const uploaded = await saveUploadedFile(file!, "signup-requests");
  if (!uploaded.ok) {
    fail(uploaded.error);
  }

  try {
    await prisma.user.create({
      data: {
        loginId,
        name,
        phone,
        email,
        privacyConsent,
        passwordHash: tempPasswordHash,
        role: "CLIENT",
        status: "PENDING",
        mustChangePassword: true,
        companyName,
        businessNo,
        pickupAddress,
        pickupZipcode: pickupZipcode || null,
        attachmentUrl: uploaded.url,
        attachmentName: uploaded.name,
      },
    });
  } catch (err) {
    // 계정 생성이 실패하면 방금 저장한 첨부파일이 아무도 참조하지 않는 채로 디스크에 남으므로 정리
    await unlink(path.join(process.cwd(), "public", uploaded.url)).catch(() => {});
    throw err;
  }

  redirect("/signup?success=1");
}
