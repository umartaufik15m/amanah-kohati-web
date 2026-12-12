import { buatSesi, COOKIE_PULANG, daftarAkun, opsiCookie, pendaftaranDibuka, validasiAkun } from "@/lib/pulang";
import { gerbang, ipDari, json, terlaluSering } from "@/lib/pulang-api";

export async function POST(req: Request) {
  const g = await gerbang();
  if (g) return g;
  if (terlaluSering("daftar:" + ipDari(req), 10, 10 * 60_000)) return json({ error: "Terlalu banyak percobaan. Coba lagi nanti." }, 429);
  if (!(await pendaftaranDibuka())) return json({ error: "Pendaftaran sudah ditutup. Hubungi Umar." }, 403);
  const b = await req.json().catch(() => ({}));
  if (b.website) return json({ ok: true });
  const v = validasiAkun(b);
  if (!v.data) return json({ error: v.galat }, 400);
  const ok = await daftarAkun(v.data);
  if (!ok) return json({ error: "Nomor WA ini sudah terdaftar. Silakan masuk dengan PIN." }, 409);
  const res = json({ ok: true });
  res.cookies.set(COOKIE_PULANG, buatSesi(v.data.wa), opsiCookie);
  return res;
}
