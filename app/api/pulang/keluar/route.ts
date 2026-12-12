import { COOKIE_PULANG } from "@/lib/pulang";
import { json } from "@/lib/pulang-api";

export async function POST() {
  const res = json({ ok: true });
  res.cookies.set(COOKIE_PULANG, "", { path: "/", maxAge: 0 });
  return res;
}
