import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import type { User } from "@prisma/client";

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

export type LoginCheckResult = { ok: true; user: User } | { ok: false; reason: "notfound" | "locked" | "wrongpassword" };

// 무차별대입(brute-force) 방어 — 계정당 실패 횟수를 세어 일정 횟수 이상이면 일정 시간 잠금
export async function checkLogin(loginId: string, password: string): Promise<LoginCheckResult> {
  const user = await prisma.user.findUnique({ where: { loginId } });
  if (!user) return { ok: false, reason: "notfound" };

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return { ok: false, reason: "locked" };
  }

  const passwordOk = await bcrypt.compare(password, user.passwordHash);
  if (!passwordOk) {
    const nextCount = user.failedLoginCount + 1;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: nextCount,
        lockedUntil: nextCount >= MAX_ATTEMPTS ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000) : null,
      },
    });
    return { ok: false, reason: "wrongpassword" };
  }

  if (user.failedLoginCount > 0 || user.lockedUntil) {
    await prisma.user.update({ where: { id: user.id }, data: { failedLoginCount: 0, lockedUntil: null } });
  }

  return { ok: true, user };
}
