import { getAkun, getCfgCheckin, getCheckin, getInfo, statusCheckin, getTiket, tiketPublik, waDariSesi } from "@/lib/pulang";
import { gerbang, json } from "@/lib/pulang-api";

export const dynamic = "force-dynamic";

export async function GET() {
  const g = await gerbang();
  if (g) return g;
  const wa = await waDariSesi();
  if (!wa) return json({ akun: null });
  const [akun, tiket, info] = await Promise.all([getAkun(wa), getTiket(wa), getInfo()]);
  const cfg = await getCfgCheckin();
  const sc = statusCheckin(cfg);
  const checkin =
    akun?.status === "Penuh" && sc !== "mati"
      ? { judul: cfg.judul, status: sc, radius: cfg.radius, buka: cfg.buka, tutup: cfg.tutup, waktu: ((await getCheckin(wa)) ?? "").split("|")[0] || null }
      : null;
  return json({ akun, tiket: tiketPublik(tiket), info: info.aktif && info.teks.trim() ? info : null, checkin });
}
