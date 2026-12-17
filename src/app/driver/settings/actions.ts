"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireDriver } from "@/lib/guard";

const PAGE = "/driver/settings";

function fail(message: string): never {
  redirect(`${PAGE}?error=${encodeURIComponent(message)}`);
}

export async function changeMyPasswordDriverAction(formData: FormData) {
  const session = await requireDriver();
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");

  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.userId } });
  const ok = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!ok) {
    fail("현재 비밀번호가 올바르지 않습니다.");
  }
  if (newPassword.length < 6) {
    fail("새 비밀번호는 6자 이상이어야 합니다.");
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash, mustChangePassword: false } });

  redirect(`${PAGE}?success=1`);
}
