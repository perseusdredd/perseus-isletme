"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { auth, signIn, signOut } from "@/auth";

export type FormState = { error?: string } | undefined;

const registerSchema = z.object({
  name: z.string().min(2, "Ad en az 2 karakter olmalı"),
  email: z.string().email("Geçerli bir e-posta girin"),
  password: z.string().min(8, "Şifre en az 8 karakter olmalı"),
});

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  const p = registerSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const invite = process.env.SIGNUP_CODE;
  if (invite && String(fd.get("code") ?? "").trim() !== invite) return { error: "Davet kodu geçersiz" };
  const email = p.data.email.toLowerCase();
  if (await db.user.findUnique({ where: { email } })) return { error: "Bu e-posta zaten kayıtlı" };
  await db.user.create({
    data: { email, name: p.data.name, passwordHash: await bcrypt.hash(p.data.password, 10) },
  });
  try {
    await signIn("credentials", { email, password: p.data.password, redirectTo: "/app/onboarding" });
  } catch (e) {
    if (e instanceof AuthError) return { error: "Giriş yapılamadı" };
    throw e;
  }
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  try {
    await signIn("credentials", {
      email: String(fd.get("email") ?? "").toLowerCase(),
      password: String(fd.get("password") ?? ""),
      redirectTo: "/app",
    });
  } catch (e) {
    if (e instanceof AuthError) return { error: "E-posta veya şifre hatalı" };
    throw e;
  }
}

export async function logout() {
  await signOut({ redirectTo: "/giris" });
}

const businessSchema = z.object({
  name: z.string().min(2, "İşletme adı gerekli"),
  category: z.string().min(2, "Kategori gerekli"),
  city: z.string().min(2, "Şehir gerekli"),
  description: z.string().optional(),
  tone: z.string().default("samimi"),
  phone: z.string().optional(),
  website: z.string().optional(),
});

export async function saveBusiness(_: FormState, fd: FormData): Promise<FormState> {
  const session = await auth();
  if (!session?.user?.id) redirect("/giris");
  const p = businessSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const userId = session.user.id;
  const b = await db.business.upsert({
    where: { userId },
    create: { ...p.data, userId },
    update: p.data,
  });
  for (const type of ["REVIEWS", "SOCIAL", "ADS"] as const) {
    await db.module.upsert({
      where: { businessId_type: { businessId: b.id, type } },
      create: { businessId: b.id, type, level: 1, maxLevel: type === "ADS" ? 2 : 4 },
      update: {},
    });
  }
  redirect("/app");
}
