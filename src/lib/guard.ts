import { redirect } from "next/navigation";
import { getSession, type SessionPayload } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function requireOperator(): Promise<SessionPayload & { orgName: string }> {
  const session = await getSession("OPERATOR");
  if (!session || (session.role !== "OPERATOR" && session.role !== "SUPER_ADMIN")) {
    redirect("/login");
  }
  return { ...session!, orgName: "센터스토어" };
}

// 슈퍼관리자 전용 기능(슈퍼관리자 계정 발급, 계정 등급 변경 등) 가드
export async function requireSuperAdmin(): Promise<SessionPayload & { orgName: string }> {
  const session = await getSession("OPERATOR");
  if (!session || session.role !== "SUPER_ADMIN") {
    redirect("/login");
  }
  return { ...session!, orgName: "센터스토어" };
}

export async function requireClient(): Promise<SessionPayload & { orgName: string }> {
  const session = await getSession("CLIENT");
  if (!session || (session.role !== "CLIENT" && session.role !== "SUPER_ADMIN") || !session.clientId) {
    redirect("/login");
  }
  const client = await prisma.clientCompany.findUnique({
    where: { id: session!.clientId! },
    select: { name: true },
  });
  return { ...session!, orgName: client?.name ?? session!.name };
}

export async function requireDriver(): Promise<SessionPayload> {
  const session = await getSession("DRIVER");
  if (!session || (session.role !== "DRIVER" && session.role !== "SUPER_ADMIN")) {
    redirect("/driver/login");
  }
  return session!;
}
