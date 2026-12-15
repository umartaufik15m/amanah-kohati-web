import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Website ditutup sementara. Untuk membuka lagi: set env SITUS_BUKA=1 di Vercel lalu redeploy.
// Hanya /admin dan /api/admin yang tetap jalan.
export function proxy(request: NextRequest) {
  if (process.env.SITUS_BUKA === "1") return NextResponse.next();
  if (request.nextUrl.pathname.startsWith("/api/pulang")) {
    return NextResponse.json({ error: "Sedang perbaikan server. Silakan coba lagi nanti." }, { status: 503 });
  }
  const url = request.nextUrl.clone();
  url.pathname = "/tutup";
  const res = NextResponse.rewrite(url);
  res.headers.set("X-Robots-Tag", "noindex");
  return res;
}

export const config = {
  matcher: ["/((?!admin|api/admin|tutup|_next|images|icon|favicon|robots\\.txt|sitemap\\.xml|.*\\.[a-zA-Z0-9]+$).*)"],
};
