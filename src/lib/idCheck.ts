"use server";

import { prisma } from "@/lib/prisma";

export async function checkLoginIdAvailable(loginId: string): Promise<boolean> {
  const trimmed = loginId.trim();
  if (!trimmed) return false;
  const existing = await prisma.user.findUnique({ where: { loginId: trimmed } });
  return !existing;
}
