import { ubahPin, waDariSesi } from "@/lib/pulang";
import { gerbang, ipDari, json, terlaluSering } from "@/lib/pulang-api";

export async function POST(req: Request) {
  const g = await gerbang();
  if (g) return g;
  const wa = await waDariSesi();
  if (!wa) return json({ error: "Silakan masuk dulu." }, 401);
  if (terlaluSering("pin:" + ipDari(req), 20, 10 * 60_000)) return json({ error: "Terlalu banyak percobaan. Coba lagi nanti." }, 429);
  const b = await req.json().catch(() => ({}));
  const gagal = await ubahPin(wa, String(b.lama ?? ""), String(b.baru ?? ""));
  if (gagal) return json({ error: gagal }, 400);
  return json({ ok: true });
}
