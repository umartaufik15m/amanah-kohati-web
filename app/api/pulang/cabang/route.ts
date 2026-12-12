import { getAkun, temanCabang, waDariSesi } from "@/lib/pulang";
import { gerbang, json } from "@/lib/pulang-api";

export const dynamic = "force-dynamic";

export async function GET() {
  const g = await gerbang();
  if (g) return g;
  const wa = await waDariSesi();
  if (!wa) return json({ error: "Silakan masuk dulu." }, 401);
  const akun = await getAkun(wa);
  if (!akun) return json({ error: "Akun tidak ditemukan." }, 404);
  return json({ cabang: akun.cabang, anggota: await temanCabang(akun.cabang, wa) });
}
