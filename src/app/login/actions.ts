"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, type AppSlot } from "@/lib/auth";
import { checkLogin } from "@/lib/loginGuard";

export async function loginAction(formData: FormData) {
  const loginId = String(formData.get("loginId") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const result = await checkLogin(loginId, password);
  if (!result.ok) {
    if (result.reason === "locked") {
      redirect("/login?error=locked");
    }
    redirect("/login?error=1");
  }

  const user = result.user;

  // CLIENT뿐 아니라 자가가입 가능한 OPERATOR도 승인 전(PENDING)/거부(REJECTED) 상태일 수 있으므로
  // role 제한 없이 공통으로 막음 (driver/login/actions.ts와 동일한 패턴)
  if (user.status === "PENDING") {
    redirect("/login?error=pending");
  }
  if (user.status === "REJECTED") {
    redirect("/login?error=rejected");
  }
  if (user.role === "DRIVER") {
    redirect("/login?error=wrongapp");
  }

  // 화면에서 유형을 선택하지 않고 아이디로만 판별함 — CLIENT 계정, 또는 고객사가 지정된
  // 슈퍼관리자(csuper 등)는 고객사 화면으로, 나머지(OPERATOR/고객사 미지정 슈퍼관리자)는 운영자 화면으로 감
  const isClientView = user.role === "CLIENT" || (user.role === "SUPER_ADMIN" && !!user.clientId);
  const appSlot: AppSlot = isClientView ? "CLIENT" : "OPERATOR";

  await createSession(
    {
      userId: user.id,
      role: user.role,
      clientId: user.clientId,
      name: user.name,
      mustChangePassword: user.mustChangePassword,
      // 슈퍼관리자의 고객사 화면 로그인은 "고객 화면 보기"와 마찬가지로 실제 그 회사 소속 계정이
      // 아니므로, userId 기준 본인 계정 변경 액션(비밀번호 변경 등)이 슈퍼관리자 자신의 실제 로그인
      // 자격증명을 건드리지 않도록 동일하게 표시해둠
      impersonatedByOperatorId: user.role === "SUPER_ADMIN" && appSlot === "CLIENT" ? user.id : null,
    },
    appSlot
  );
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  if (user.mustChangePassword) {
    redirect(`/change-password?role=${appSlot === "CLIENT" ? "client" : "operator"}`);
  }

  redirect(appSlot === "CLIENT" ? "/client/orders/new" : "/operator/dashboard");
}
