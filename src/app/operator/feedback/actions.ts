"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireOperator } from "@/lib/guard";

const PAGE = "/operator/feedback";

export async function markFeedbackDoneAction(formData: FormData) {
  await requireOperator();
  const id = String(formData.get("id"));
  await prisma.feedbackReport.update({ where: { id }, data: { status: "DONE" } });
  revalidatePath(PAGE);
}

export async function reopenFeedbackAction(formData: FormData) {
  await requireOperator();
  const id = String(formData.get("id"));
  await prisma.feedbackReport.update({ where: { id }, data: { status: "OPEN" } });
  revalidatePath(PAGE);
}
