import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Website ditutup sementara. Untuk membuka lagi: set env SITUS_BUKA=1 di Vercel lalu redeploy.
// /admin, /pulang, dan /api tetap jalan.
export function proxy(request: NextRequest) {
  if (process.env.SITUS_BUKA === "1") return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = "/tutup";
  const res = NextResponse.rewrite(url);
  res.headers.set("X-Robots-Tag", "noindex");
  return res;
}

export const config = {
  matcher: ["/((?!admin|pulang|api|tutup|_next|images|icon|favicon|robots\\.txt|sitemap\\.xml|.*\\.[a-zA-Z0-9]+$).*)"],
};
