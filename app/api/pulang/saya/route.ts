import { getAkun, getInfo, getTiket, tiketPublik, waDariSesi } from "@/lib/pulang";
import { gerbang, json } from "@/lib/pulang-api";

export const dynamic = "force-dynamic";

export async function GET() {
  const g = await gerbang();
  if (g) return g;
  const wa = await waDariSesi();
  if (!wa) return json({ akun: null });
  const [akun, tiket, info] = await Promise.all([getAkun(wa), getTiket(wa), getInfo()]);
  return json({ akun, tiket: tiketPublik(tiket), info: info.aktif && info.teks.trim() ? info : null });
}
