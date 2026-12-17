"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireClient } from "@/lib/guard";
import { normalizePhone } from "@/lib/phone";
import { isEmergencyLoginId } from "@/lib/protectedAccounts";

const PAGE = "/client/info/account";
const MAX_ACCOUNTS_PER_COMPANY = 5;

function fail(message: string): never {
  redirect(`${PAGE}?error=${encodeURIComponent(message)}`);
}

// "계정 추가 신청" — 예전에는 /signup 전체 페이지로 이동해야 했고 그 과정에서 로그인 화면으로
// 튕겨나온 것처럼 보여 혼란을 줬음. 이미 소속 회사가 정해져 있는 동료 추가 건이므로 굳이
// 전체 회원가입 절차를 다시 탈 필요 없이, 현재 세션을 그대로 유지한 채 팝업에서 바로 신청 처리함.
export async function requestAddAccountAction(formData: FormData) {
  const session = await requireClient();
  const clientId = session.clientId!;

  const count = await prisma.user.count({ where: { clientId, role: "CLIENT", status: { in: ["PENDING", "ACTIVE"] } } });
  if (count >= MAX_ACCOUNTS_PER_COMPANY) {
    fail("계정은 최대 5개(신청중 포함)까지 등록 가능합니다.");
  }

  const name = String(formData.get("name") ?? "").trim();
  const loginId = String(formData.get("loginId") ?? "").trim();
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  const email = String(formData.get("email") ?? "").trim();
  const privacyConsent = String(formData.get("privacyConsent") ?? "") === "1";
  if (!name || !loginId || !email) {
    fail("모든 필수 항목을 입력해 주세요.");
  }
  if (!privacyConsent) {
    fail("개인정보 수집·이용에 동의해 주세요.");
  }

  const existing = await prisma.user.findUnique({ where: { loginId } });
  if (existing) {
    fail("이미 사용 중인 아이디입니다.");
  }

  const tempPasswordHash = await bcrypt.hash(crypto.randomUUID(), 10);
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
      clientId,
    },
  });

  revalidatePath(PAGE);
  redirect(PAGE);
}

export async function updateAccountContactAction(formData: FormData) {
  const session = await requireClient();
  const targetUserId = String(formData.get("userId"));

  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target || target.clientId !== session.clientId) {
    fail("대상 계정을 찾을 수 없습니다.");
  }
  if (isEmergencyLoginId(target!.loginId)) {
    fail("비상계정은 변경할 수 없습니다.");
  }

  await prisma.user.update({
    where: { id: targetUserId },
    data: {
      phone: normalizePhone(String(formData.get("phone") ?? "")),
      email: String(formData.get("email") ?? "").trim() || null,
    },
  });
  revalidatePath(PAGE);
  redirect(PAGE);
}

// 대상 계정의 "현재 비밀번호"를 확인하고 바꾸는 방식 — 회사 관리자가 동료 계정 비밀번호를 임의로
// 바꾸는 게 아니라, 그 계정의 현재 비밀번호를 아는 사람만 바꿀 수 있도록 함(본인 계정 포함 동일 규칙).
export async function changeAccountPasswordAction(formData: FormData) {
  const session = await requireClient();
  const targetUserId = String(formData.get("userId"));

  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target || target.clientId !== session.clientId) {
    fail("대상 계정을 찾을 수 없습니다.");
  }
  if (isEmergencyLoginId(target!.loginId)) {
    fail("비상계정은 변경할 수 없습니다.");
  }

  // "고객 화면 보기"(운영자) 또는 슈퍼관리자의 "고객사" 로그인 세션에서 본인 계정 비밀번호를 바꾸면
  // 실제로는 로그인한 사람 본인(운영자/슈퍼관리자)의 비밀번호가 바뀌는 사고로 이어짐
  if (session.impersonatedByOperatorId && targetUserId === session.userId) {
    fail("고객 화면 보기 중에는 비밀번호를 변경할 수 없습니다. 실제 고객사 계정으로 로그인해서 변경해 주세요.");
  }

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  const ok = await bcrypt.compare(currentPassword, target!.passwordHash);
  if (!ok) {
    fail("현재 비밀번호가 올바르지 않습니다.");
  }
  if (newPassword.length < 6) {
    fail("새 비밀번호는 6자 이상이어야 합니다.");
  }
  if (newPassword !== confirmPassword) {
    fail("새 비밀번호와 비밀번호 확인이 일치하지 않습니다.");
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({ where: { id: targetUserId }, data: { passwordHash, mustChangePassword: false } });
  revalidatePath(PAGE);
  redirect(PAGE);
}

export async function deleteAccountAction(formData: FormData) {
  const session = await requireClient();
  const targetUserId = String(formData.get("userId"));

  if (targetUserId === session.userId) {
    fail("현재 로그인한 계정은 스스로 삭제할 수 없습니다. 다른 관리자 계정으로 삭제해 주세요.");
  }

  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target || target.clientId !== session.clientId) {
    fail("삭제할 계정을 찾을 수 없습니다.");
  }
  if (isEmergencyLoginId(target!.loginId)) {
    fail("비상계정은 삭제할 수 없습니다.");
  }

  await prisma.user.delete({ where: { id: targetUserId } });
  revalidatePath(PAGE);
  redirect(PAGE);
}
