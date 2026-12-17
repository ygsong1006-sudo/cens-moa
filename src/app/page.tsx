import { redirect } from "next/navigation";
import { getAnySessionWithSlot } from "@/lib/auth";

export default async function Home() {
  // role이 아니라 세션이 담긴 쿠키 슬롯 기준으로 분기 — SUPER_ADMIN은 role이 "OPERATOR"가 아니라
  // "SUPER_ADMIN"이라 role만 보면 항상 고객사 화면으로 잘못 튕겨나가는 문제가 있었음
  const found = await getAnySessionWithSlot();
  if (!found) redirect("/login");
  if (found.slot === "OPERATOR") redirect("/operator/dashboard");
  if (found.slot === "DRIVER") redirect("/driver");
  redirect("/client/orders/new");
}
