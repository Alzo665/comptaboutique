"use server";

import { cookies } from "next/headers";
import { COOKIE_LANGUE, estLangue } from "@/lib/i18n";

export async function changerLangue(langue: string) {
  if (!estLangue(langue)) return;
  (await cookies()).set(COOKIE_LANGUE, langue, {
    path: "/",
    maxAge: 365 * 24 * 3600,
    sameSite: "lax",
  });
}
