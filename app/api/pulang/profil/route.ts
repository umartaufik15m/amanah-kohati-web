import { buatSesi, getAkun, COOKIE_PULANG, masuk, opsiCookie, ubahAkun, validasiAkun, waDariSesi } from "@/lib/pulang";
import { gerbang, ipDari, json, terlaluSering } from "@/lib/pulang-api";

export async function POST(req: Request) {
  const g = await gerbang();
  if (g) return g;
  const wa = await waDariSesi();
  if (!wa) return json({ error: "Silakan masuk dulu." }, 401);
  if (terlaluSering("profil:" + ipDari(req), 30, 10 * 60_000)) return json({ error: "Terlalu banyak percobaan. Coba lagi nanti." }, 429);
  const b = await req.json().catch(() => ({}));
  const sekarang = await getAkun(wa);
  if (!sekarang) return json({ error: "Akun tidak ditemukan." }, 404);
  // cabang hanya bisa diubah admin
  const v = validasiAkun({ ...b, cabang: sekarang.cabang, pin: "000000" });
  if (!v.data) return json({ error: v.galat }, 400);
  const d = v.data;
  const ganti = d.wa !== wa;
  if (ganti) {
    const cek = await masuk(wa, String(b.pinSaatIni ?? ""));
    if (!cek.ok) return json({ error: "Untuk mengganti nomor WA, isi PIN-mu saat ini dengan benar." }, 403);
  }
  const gagal = await ubahAkun(wa, { nama: d.nama, cabang: d.cabang, status: d.status, penginapan: d.penginapan, kamar: d.kamar, waBaru: ganti ? d.wa : undefined });
  if (gagal) return json({ error: gagal }, 400);
  const res = json({ ok: true });
  if (ganti) res.cookies.set(COOKIE_PULANG, buatSesi(d.wa), opsiCookie);
  return res;
}
