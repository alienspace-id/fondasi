import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type User = { id: string; email: string };

// Halaman tujuan setelah login lewat link email. Disimpan di cookie saat link diminta,
// karena template email {{ .TokenHash }} tidak membawa parameter next.
export const LOGIN_NEXT_COOKIE = "login_next";

// getClaims memverifikasi token login, jadi aman dipakai untuk melindungi halaman.
// Jangan pakai getSession untuk keputusan akses: isinya tidak diverifikasi.
export async function getUser(): Promise<User | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : "" };
}

// next: path halaman ini, supaya pengguna kembali ke sini setelah login.
export async function requireUser(next?: string): Promise<User> {
  const user = await getUser();
  if (!user) redirect(next ? `/masuk?next=${encodeURIComponent(next)}` : "/masuk");
  return user;
}

// Hanya izinkan redirect ke path di situs sendiri, bukan ke domain lain.
// Jangan dicek dengan regex: browser membuang tab dan baris baru di URL, jadi "/\t/evil.com"
// dibaca sebagai "//evil.com". Path diurai dengan parser URL yang sama, lalu asalnya dicek.
export function safeNext(value: string | null | undefined, fallback = "/akun"): string {
  if (!value?.startsWith("/")) return fallback;
  const base = "http://situs.invalid";
  try {
    const url = new URL(value, base);
    return url.origin === base ? url.pathname + url.search + url.hash : fallback;
  } catch {
    return fallback;
  }
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
