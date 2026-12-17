"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { Role } from "@prisma/client";

// 화면 어디서든 띄우는 피드백 위젯의 제출 액션 — 로그인 역할 불문(고객사/운영자/수거기사 모두)
// 사용 가능해야 하므로 특정 role의 guard를 걸지 않음. 값은 위젯을 렌더링한 서버 컴포넌트가
// 이미 알고 있는 세션 정보(role/name)를 hidden input으로 그대로 흘려보낸 것을 신뢰함 — 피드백
// 기록일 뿐 권한이 필요한 조작이 아니므로 그 이상의 검증은 불필요함
export async function submitFeedbackAction(formData: FormData) {
  const reporterRole = String(formData.get("reporterRole") ?? "CLIENT") as Role;
  const reporterName = String(formData.get("reporterName") ?? "익명");
  const pageUrl = String(formData.get("pageUrl") ?? "");
  const message = String(formData.get("message") ?? "").trim();
  if (!message) return;

  await prisma.feedbackReport.create({
    data: { reporterRole, reporterName, pageUrl, message },
  });
  revalidatePath("/operator/feedback");
}
