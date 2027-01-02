import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export default async function proxy(request: NextRequest) {
  // Design-only preview is independent of the production auth configuration.
  // Never apply this to authenticated dashboard routes or API endpoints.
  if (process.env.VERCEL_ENV === "preview" && ["/", "/design-preview"].includes(request.nextUrl.pathname)) {
    return NextResponse.next();
  }
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!api/local-capture-normalize/?$|_next/static|_next/image|favicon.ico|.*\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
