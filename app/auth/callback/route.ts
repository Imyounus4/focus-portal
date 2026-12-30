import { NextResponse, type NextRequest } from "next/server";
import { ensureProfile } from "@/lib/profile";
import { safePath } from "@/lib/safe-path";
import { createClient } from "@/utils/supabase/server";

/** Landing point for the link in Supabase's confirmation email. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safePath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      await ensureProfile(supabase, data.user);
      return NextResponse.redirect(new URL(next, request.url));
    }
  }

  // The exchange only works in the browser that signed up. A Home Screen app's
  // links open in Safari instead, so ask for the password there.
  const login = new URL("/login", request.url);
  login.searchParams.set("next", next);
  if (code) login.searchParams.set("confirmed", "1");
  return NextResponse.redirect(login);
}
