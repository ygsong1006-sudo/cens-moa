"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession, getAnySessionWithSlot, createSession, type AppSlot } from "@/lib/auth";

export async function changePasswordAction(formData: FormData) {
  // 화면에 렌더링된 계정과 동일한 슬롯을 그대로 사용 — 여러 슬롯이 동시에 로그인돼 있어도
  // (운영자 콘솔을 켜둔 채 신규 기사를 온보딩하는 경우 등) 엉뚱한 계정 비밀번호가 바뀌지 않도록 함
  const formSlot = String(formData.get("slot") ?? "");
  const isValidSlot = formSlot === "OPERATOR" || formSlot === "CLIENT" || formSlot === "DRIVER";
  const found = isValidSlot
    ? await getSession(formSlot as AppSlot).then((session) => (session ? { session, slot: formSlot as AppSlot } : null))
    : null;
  const resolved = found ?? (await getAnySessionWithSlot());
  if (!resolved) redirect("/login");
  const { session, slot } = resolved!;

  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (newPassword.length < 6) {
    redirect("/change-password?error=short");
  }
  if (newPassword !== confirmPassword) {
    redirect("/change-password?error=mismatch");
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  const user = await prisma.user.update({
    where: { id: session.userId },
    data: { passwordHash, mustChangePassword: false },
  });

  await createSession(
    {
      userId: user.id,
      role: user.role,
      clientId: user.clientId,
      name: user.name,
      mustChangePassword: false,
    },
    slot
  );

  if (slot === "OPERATOR") redirect("/operator/dashboard");
  if (slot === "DRIVER") redirect("/driver");
  redirect("/client/orders/new");
}
