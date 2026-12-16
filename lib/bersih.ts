import { del, list } from "@vercel/blob";
import { blobAktif } from "@/lib/news";
import { redis, redisAktif } from "@/lib/redis";

// Penghapusan sekali jalan (Des 2026): data check-in Pleno 4 dan semua aspirasi.
// Dipanggil saat admin membuka /admin; setelah berhasil ditandai dan tidak jalan lagi.
const TANDA = "ak:bersih:checkin-aspirasi";

export async function bersihkanDataLama() {
  if (!redisAktif()) return;
  try {
    const [sudah] = await redis([["GET", TANDA]]);
    if (sudah) return;
    await redis([["DEL", "ak:pl:ci"], ["DEL", "ak:pl:ci:cfg"], ["DEL", "ak:aspirasi"]]);
    if (blobAktif()) {
      let cursor: string | undefined;
      do {
        const r = await list({ prefix: "aspirasi/", cursor });
        if (r.blobs.length) await del(r.blobs.map((b) => b.url));
        cursor = r.hasMore ? r.cursor : undefined;
      } while (cursor);
    }
    await redis([["SET", TANDA, new Date().toISOString()]]);
  } catch (e) {
    console.error("Gagal membersihkan data lama", e);
  }
}
