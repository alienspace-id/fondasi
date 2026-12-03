"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LOGIN_NEXT_COOKIE, safeNext, siteUrl } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { sent?: string; error?: string };

// Login tanpa password: Supabase mengirim link masuk ke email.
export async function signInWithEmail(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Alamat email tidak valid." };

  const next = safeNext(String(formData.get("next") ?? ""));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${siteUrl()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error) {
    console.error("signInWithOtp", error);
    // Batas kirim email bawaan Supabase sangat kecil tanpa SMTP sendiri; lihat README.
    return { error: error.status === 429 ? "Terlalu banyak permintaan. Coba lagi beberapa menit lagi." : "Link masuk belum bisa dikirim. Coba lagi." };
  }
  // Dibaca /auth/confirm, karena template email {{ .TokenHash }} tidak membawa next.
  // Berlaku selama link masuk Supabase (bawaan 1 jam).
  (await cookies()).set(LOGIN_NEXT_COOKIE, next, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60,
    path: "/",
  });
  return { sent: email };
}

export async function signInWithGoogle(formData: FormData) {
  const next = safeNext(String(formData.get("next") ?? ""));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${siteUrl()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect("/masuk?error=google");
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
