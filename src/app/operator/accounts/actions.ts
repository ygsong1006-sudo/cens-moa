"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireOperator, requireSuperAdmin } from "@/lib/guard";
import { generateClientCode } from "@/lib/clientCode";
import { normalizePhone } from "@/lib/phone";
import { sendInitialPasswordMail } from "@/lib/mailer";
import { isEmergencyLoginId } from "@/lib/protectedAccounts";
import type { Role } from "@prisma/client";

const PAGE = "/operator/accounts";

function genPassword() {
  return Math.random().toString(36).slice(-4) + Math.random().toString(36).slice(-4);
}

function fail(message: string): never {
  redirect(`${PAGE}?error=${encodeURIComponent(message)}`);
}

export async function approveAccountAction(formData: FormData) {
  await requireOperator();
  const userId = String(formData.get("userId"));
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

  let clientId = user.clientId;

  // 회원가입(신규가입)으로 들어온 고객사 신청은 승인 전까지 clientId가 없음(신규 회사일 수 있어서) —
  // 승인 시점에 같은 사업자번호의 기존 회사가 있으면 합류시키고, 없으면 신청 정보로 새 회사를 만듦
  if (user.role === "CLIENT" && !clientId) {
    const existingCompany = user.businessNo
      ? await prisma.clientCompany.findFirst({ where: { businessNo: user.businessNo } })
      : null;

    if (existingCompany) {
      clientId = existingCompany.id;
    } else {
      const code = await generateClientCode(user.companyName ?? user.name);
      const newCompany = await prisma.clientCompany.create({
        data: {
          code,
          name: user.companyName ?? user.name,
          businessNo: user.businessNo,
          contactName: user.name,
          contactPhone: user.phone,
          contactEmail: user.email,
          pickupAddress: user.pickupAddress,
          pickupZipcode: user.pickupZipcode,
          attachmentUrl: user.attachmentUrl,
          attachmentName: user.attachmentName,
        },
      });
      clientId = newCompany.id;
      // 신규 회사는 집화지 1개와 기본 발송인 1명(본인)이 있어야 주문등록 화면에서 바로 쓸 수 있음
      const location = await prisma.pickupLocation.create({
        data: {
          clientId: newCompany.id,
          name: "집화지1",
          address: newCompany.pickupAddress ?? "",
          zipcode: newCompany.pickupZipcode,
          phone: user.phone,
          isDefault: true,
        },
      });
      await prisma.sender.create({
        data: {
          clientId: newCompany.id,
          name: newCompany.name,
          address: newCompany.pickupAddress ?? "",
          zipcode: newCompany.pickupZipcode,
          phone: user.phone,
          isDefault: true,
          pickupLocationId: location.id,
        },
      });
    }
  }

  const tempPassword = genPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 10);

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { status: "ACTIVE", passwordHash, mustChangePassword: true, clientId },
  });
  if (updated.email) {
    await sendInitialPasswordMail(updated.email, updated.loginId, tempPassword);
  }
  redirect(`${PAGE}?issuedFor=${encodeURIComponent(updated.loginId)}&issuedPw=${tempPassword}`);
}

export async function rejectAccountAction(formData: FormData) {
  await requireOperator();
  const userId = String(formData.get("userId"));
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (isEmergencyLoginId(user.loginId)) {
    fail("비상계정은 비활성화할 수 없습니다.");
  }

  // PENDING 신청을 거부하면 REJECTED, 이미 운영 중이던(ACTIVE) 계정을 끄면 INACTIVE —
  // 이 둘은 의미가 다르므로 "승인거부"/"계정비활성화" 라벨도 서로 다르게 보여줌
  const newStatus = user.status === "PENDING" ? "REJECTED" : "INACTIVE";
  if (user.status === "ACTIVE" && user.role === "DRIVER") {
    await prisma.driverClientAssignment.deleteMany({ where: { driverId: userId } });
  }
  await prisma.user.update({ where: { id: userId }, data: { status: newStatus } });
  revalidatePath(PAGE);
}

export async function resetAccountPasswordAction(formData: FormData) {
  await requireOperator();
  const userId = String(formData.get("userId"));
  const target = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (isEmergencyLoginId(target.loginId)) {
    fail("비상계정은 비밀번호를 초기화할 수 없습니다.");
  }
  const tempPassword = genPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 10);
  const user = await prisma.user.update({ where: { id: userId }, data: { passwordHash, mustChangePassword: true } });
  if (user.email) {
    await sendInitialPasswordMail(user.email, user.loginId, tempPassword);
  }
  redirect(`${PAGE}?issuedFor=${encodeURIComponent(user.loginId)}&issuedPw=${tempPassword}`);
}

export async function createAccountAction(formData: FormData) {
  const session = await requireOperator();
  const role = String(formData.get("role")) as Role;
  const loginId = String(formData.get("loginId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  const email = String(formData.get("email") ?? "").trim() || null;
  const clientId = String(formData.get("clientId") ?? "") || null;
  const vehicleNo = String(formData.get("vehicleNo") ?? "").trim() || null;

  // 슈퍼관리자 계정 발급은 슈퍼관리자만 가능 — 일반 관리자가 스스로를 슈퍼관리자로 만드는 권한상승을 막기 위함
  if (role === "SUPER_ADMIN" && session.role !== "SUPER_ADMIN") {
    fail("슈퍼관리자 계정 발급은 슈퍼관리자만 가능합니다.");
  }

  const existing = await prisma.user.findUnique({ where: { loginId } });
  if (existing) {
    fail("이미 사용 중인 아이디입니다.");
  }

  const tempPassword = genPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 10);

  await prisma.user.create({
    data: {
      loginId,
      name,
      phone,
      email,
      privacyConsent: true, // 운영자가 직접 발급하는 계정이므로 운영자 책임 하에 동의 처리됨
      role,
      status: "ACTIVE",
      mustChangePassword: true,
      passwordHash,
      clientId: role === "CLIENT" ? clientId : null,
      vehicleNo: role === "DRIVER" ? vehicleNo : null,
      phoneVerified: role === "DRIVER" ? true : false,
    },
  });
  if (email) {
    await sendInitialPasswordMail(email, loginId, tempPassword);
  }
  redirect(`${PAGE}?issuedFor=${encodeURIComponent(loginId)}&issuedPw=${tempPassword}`);
}

// 계정 등급(역할) 변경 — 슈퍼관리자 전용. 특정 아이디를 슈퍼관리자로 승급하거나 반대로 강등하는 등
// 이미 발급된 계정의 구조를 나중에 조정할 수 있도록 함
export async function changeAccountRoleAction(formData: FormData) {
  const session = await requireSuperAdmin();
  const userId = String(formData.get("userId"));
  const newRole = String(formData.get("newRole")) as Role;
  const clientId = String(formData.get("clientId") ?? "") || null;

  if (userId === session.userId) {
    fail("본인 계정의 등급은 변경할 수 없습니다.");
  }
  if (newRole === "CLIENT" && !clientId) {
    fail("고객사로 변경하려면 소속 고객사를 선택해 주세요.");
  }

  const target = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (isEmergencyLoginId(target.loginId)) {
    fail("비상계정은 등급을 변경할 수 없습니다.");
  }
  if (target.role === "DRIVER" && newRole !== "DRIVER") {
    // 수거기사에서 다른 등급으로 바뀌면 배정된 고객사 정보는 더 이상 의미가 없으므로 정리
    await prisma.driverClientAssignment.deleteMany({ where: { driverId: userId } });
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      role: newRole,
      clientId: newRole === "CLIENT" ? clientId : null,
      vehicleNo: newRole === "DRIVER" ? undefined : null,
    },
  });
  revalidatePath(PAGE);
}
