import type { NextRequest } from "next/server";
import { updateSession } from "@/utils/supabase/middleware";

export function middleware(request: NextRequest) {
  return updateSession(request);
}

// Every page that reads the session must be listed here: Server Components
// can't write cookies, so this is the only place an expired token is refreshed.
export const config = {
  matcher: ["/", "/dashboard/:path*", "/profile", "/study", "/room/:path*", "/login"],
};
