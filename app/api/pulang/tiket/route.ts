import { getTiket, simpanTiket, tiketPublik, validasiTiket, waDariSesi } from "@/lib/pulang";
import { gerbang, json } from "@/lib/pulang-api";

export async function POST(req: Request) {
  const g = await gerbang();
  if (g) return g;
  const wa = await waDariSesi();
  if (!wa) return json({ error: "Sesi berakhir. Silakan masuk lagi." }, 401);
  const b = await req.json().catch(() => ({}));
  const v = validasiTiket(b);
  if (!v.data) return json({ error: v.galat }, 400);
  const r = await simpanTiket(wa, v.data);
  if (r.galat) return json({ error: r.galat }, 409);
  return json({ ok: true, tiket: tiketPublik(await getTiket(wa)) });
}
