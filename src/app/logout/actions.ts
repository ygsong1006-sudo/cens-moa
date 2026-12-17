"use server";

import { redirect } from "next/navigation";
import { destroySession, type AppSlot } from "@/lib/auth";

// AppShell은 운영자/고객사 화면에서 공용으로 쓰이므로, 지금 보고 있던 화면의 슬롯만 로그아웃함.
// 두 슬롯을 항상 같이 지우면 "세 시스템을 나란히 켜놓고 확인" 하는 설계 의도(auth.ts 참고)가
// 깨져서, 예를 들어 고객 화면에서만 로그아웃했는데 운영자 세션까지 같이 끊기는 문제가 있었음.
export async function logoutAction(formData: FormData) {
  const slot = String(formData.get("slot") ?? "");
  if (slot === "OPERATOR" || slot === "CLIENT") {
    await destroySession(slot as AppSlot);
  } else {
    // slot 정보가 없는 예외적인 경우에만 안전하게 둘 다 정리
    await destroySession("OPERATOR");
    await destroySession("CLIENT");
  }
  redirect("/login");
}
