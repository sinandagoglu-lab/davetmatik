"use server";
import { redirect } from "next/navigation";
import { users } from "@/lib/repo/users";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";
import { normalizePhone } from "@/lib/util";

function back(path: string, msg: string): never {
  redirect(`${path}?hata=${encodeURIComponent(msg)}`);
}

export async function register(fd: FormData) {
  const name = String(fd.get("name") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const type = fd.get("account_type") === "firma" ? "firma" : "bireysel";
  const company = String(fd.get("company_name") ?? "").trim() || null;
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  const kvkk = fd.get("kvkk");

  if (!name || !email || !password) back("/kayit", "Lütfen tüm alanları doldurun.");
  if (!/^\S+@\S+\.\S+$/.test(email)) back("/kayit", "Geçerli bir e-posta adresi girin.");
  if (password.length < 8) back("/kayit", "Şifre en az 8 karakter olmalı.");
  if (type === "firma" && !company) back("/kayit", "Firma adını yazın.");
  if (!kvkk) back("/kayit", "Devam etmek için KVKK aydınlatma metnini onaylayın.");
  if (users.emailExists(email)) back("/kayit", "Bu e-posta ile zaten bir hesap var.");

  const id = users.create({ email, passwordHash: hashPassword(password), name, type, company, phone });
  await createSession(id);
  redirect("/panel/yeni?ilk=1");
}

export async function login(fd: FormData) {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const u = users.credentials(email);
  if (!u || !verifyPassword(password, u.password_hash)) back("/giris", "E-posta veya şifre hatalı.");
  await createSession(u.id);
  redirect("/panel");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
