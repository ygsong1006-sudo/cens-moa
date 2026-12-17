"use server";

import { redirect } from "next/navigation";
import { destroySession } from "@/lib/auth";

export async function driverLogoutAction() {
  await destroySession("DRIVER");
  redirect("/driver/login");
}
