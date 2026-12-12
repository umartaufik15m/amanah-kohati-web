import { buatSesi, COOKIE_PULANG, masuk, opsiCookie } from "@/lib/pulang";
import { gerbang, ipDari, json, terlaluSering } from "@/lib/pulang-api";

export async function POST(req: Request) {
  const g = await gerbang();
  if (g) return g;
  if (terlaluSering("masuk:" + ipDari(req), 20, 10 * 60_000)) return json({ error: "Terlalu banyak percobaan. Coba lagi nanti." }, 429);
  const b = await req.json().catch(() => ({}));
  const r = await masuk(String(b.wa ?? ""), String(b.pin ?? ""));
  if (!r.ok) return json({ error: r.galat }, 401);
  const res = json({ ok: true });
  res.cookies.set(COOKIE_PULANG, buatSesi(r.wa), opsiCookie);
  return res;
}
