import { catatCheckin, getAkun, getCfgCheckin, jarakMeter, statusCheckin, waDariSesi } from "@/lib/pulang";
import { gerbang, ipDari, json, terlaluSering } from "@/lib/pulang-api";

export async function POST(req: Request) {
  const g = await gerbang();
  if (g) return g;
  const wa = await waDariSesi();
  if (!wa) return json({ error: "Silakan masuk dulu." }, 401);
  if (terlaluSering("checkin:" + wa, 12, 10 * 60_000) || terlaluSering("checkin-ip:" + ipDari(req), 60, 10 * 60_000)) return json({ error: "Terlalu banyak percobaan. Tunggu sebentar." }, 429);
  const akun = await getAkun(wa);
  if (!akun || akun.status !== "Penuh") return json({ error: "Check-in hanya untuk peserta berstatus Penuh." }, 403);
  const cfg = await getCfgCheckin();
  const st = statusCheckin(cfg);
  if (st === "mati") return json({ error: "Check-in belum dibuka." }, 403);
  if (st === "belum") return json({ error: "Check-in belum dibuka. Coba lagi nanti." }, 403);
  if (st === "tutup") return json({ error: "Check-in sudah ditutup. Hubungi Umar." }, 403);
  const b = await req.json().catch(() => ({}));
  const lat = Number(b.lat), lng = Number(b.lng), akurasi = Number(b.akurasi);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return json({ error: "Lokasi tidak terbaca. Aktifkan GPS lalu coba lagi." }, 400);
  const toleransi = Number.isFinite(akurasi) ? Math.min(Math.max(akurasi, 0), 100) : 0;
  if (Number.isFinite(akurasi) && akurasi > 500) return json({ error: "Sinyal GPS masih lemah. Pindah ke dekat jendela atau area terbuka, lalu coba lagi." }, 400);
  const jarak = jarakMeter(lat, lng, cfg.lat, cfg.lng);
  if (jarak > cfg.radius + toleransi) {
    const bulat = jarak < 1000 ? `${Math.round(jarak / 10) * 10} m` : `${(jarak / 1000).toFixed(1)} km`;
    return json({ error: `Kamu terdeteksi sekitar ${bulat} dari lokasi forum. Check-in dilakukan setelah kamu berada di lokasi.` }, 400);
  }
  const waktu = await catatCheckin(wa);
  return json({ ok: true, waktu: waktu.split("|")[0] });
}
