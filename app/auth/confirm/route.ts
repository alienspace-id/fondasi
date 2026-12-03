import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_NEXT_COOKIE, safeNext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Tujuan link masuk dari template email yang memakai {{ .TokenHash }}.
// Bisa dibuka di perangkat mana pun, tidak harus browser yang meminta login.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  const cookieStore = await cookies();
  // Halaman tujuan dari cookie yang dipasang saat link diminta. Di perangkat lain cookie
  // ini tidak ada, jadi pengguna masuk ke /akun.
  const next = safeNext(params.get("next") ?? cookieStore.get(LOGIN_NEXT_COOKIE)?.value);

  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      cookieStore.delete(LOGIN_NEXT_COOKIE);
      return NextResponse.redirect(new URL(next, request.url));
    }
    console.error("verifyOtp", error);
  }
  return NextResponse.redirect(new URL("/masuk?error=link", request.url));
}
