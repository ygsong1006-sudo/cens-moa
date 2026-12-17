"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { checkLogin } from "@/lib/loginGuard";

const TWELVE_HOURS = 60 * 60 * 12;
const DEFAULT_SESSION = 60 * 60 * 6; // 로그인유지 미선택 시 6시간

export async function driverLoginAction(formData: FormData) {
  const loginId = String(formData.get("loginId") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const persist = String(formData.get("persist") ?? "") === "1";

  const result = await checkLogin(loginId, password);
  if (!result.ok) {
    if (result.reason === "locked") {
      redirect("/driver/login?error=locked");
    }
    redirect("/driver/login?error=1");
  }

  const user = result.user;
  if (user.role !== "DRIVER" && user.role !== "SUPER_ADMIN") {
    redirect("/driver/login?error=1");
  }
  if (user.status === "PENDING") {
    redirect("/driver/login?error=pending");
  }
  if (user.status === "REJECTED") {
    redirect("/driver/login?error=rejected");
  }

  await createSession(
    {
      userId: user.id,
      role: user.role,
      name: user.name,
      mustChangePassword: user.mustChangePassword,
    },
    "DRIVER",
    { maxAgeSeconds: persist ? TWELVE_HOURS : DEFAULT_SESSION }
  );
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  if (user.mustChangePassword) {
    redirect("/change-password?role=driver");
  }

  redirect("/driver");
}
