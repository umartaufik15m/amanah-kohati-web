import { del, get, list } from "@vercel/blob";
import { ACCESS, blobAktif } from "@/lib/news";
import { redis, redisAktif } from "@/lib/redis";

// Aspirasi baru disimpan di Redis (hash "ak:aspirasi"), supaya tidak memakai kuota operasi Vercel Blob.
// Aspirasi lama (kalau ada) tetap dibaca dari Vercel Blob: aspirasi/<id>.json
const KEY = "ak:aspirasi";
const PREFIX = "aspirasi/";

export type Aspirasi = {
  id: string;
  nama: string;
  cabang: string;
  pesan: string;
  dibuat: string; // ISO
};

export const aspirasiAktif = () => redisAktif();

export async function simpanAspirasi(a: Omit<Aspirasi, "id" | "dibuat">) {
  const dibuat = new Date().toISOString();
  const id = `${dibuat.replace(/[:.]/g, "-")}-${Math.random().toString(36).slice(2, 8)}`;
  const data: Aspirasi = { id, dibuat, ...a };
  await redis([["HSET", KEY, id, JSON.stringify(data)]]);
  return data;
}

async function dariBlob(): Promise<Aspirasi[]> {
  if (!blobAktif()) return [];
  const out: Aspirasi[] = [];
  let cursor: string | undefined;
  do {
    const r = await list({ prefix: PREFIX, cursor });
    const items = await Promise.all(
      r.blobs
        .filter((b) => b.pathname.endsWith(".json"))
        .map(async (b) => {
          const g = await get(b.pathname, { access: ACCESS, useCache: false }).catch(() => null);
          if (!g || g.statusCode !== 200 || !g.stream) return null;
          return JSON.parse(await new Response(g.stream).text()) as Aspirasi;
        })
    );
    out.push(...items.filter((x): x is Aspirasi => Boolean(x)));
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}

export type HasilAspirasi = { aspirasi: Aspirasi[]; galat: string[] };

export async function getAspirasi(): Promise<HasilAspirasi> {
  const galat: string[] = [];
  let dariRedis: Aspirasi[] = [];
  if (redisAktif()) {
    try {
      const [h] = await redis([["HGETALL", KEY]]);
      const arr = (h as string[]) ?? [];
      for (let i = 1; i < arr.length; i += 2) {
        try {
          dariRedis.push(JSON.parse(arr[i]));
        } catch {}
      }
    } catch (e) {
      console.error("Gagal membaca aspirasi (Redis)", e);
      galat.push("Penyimpanan aspirasi (Redis) tidak bisa dibaca.");
    }
  } else {
    galat.push("Penyimpanan aspirasi belum aktif: hubungkan Upstash for Redis di Vercel (Storage).");
  }
  let lama: Aspirasi[] = [];
  try {
    lama = await dariBlob();
  } catch (e) {
    console.error("Gagal membaca aspirasi lama (Blob)", e);
    galat.push("Aspirasi lama di Vercel Blob tidak bisa dibaca (kemungkinan kuota operasi Blob bulan ini habis).");
  }
  const ids = new Set(dariRedis.map((a) => a.id));
  const semua = [...dariRedis, ...lama.filter((a) => !ids.has(a.id))];
  return { aspirasi: semua.sort((a, b) => b.dibuat.localeCompare(a.dibuat)), galat };
}

export async function hapusAspirasi(id: string) {
  if (!/^[\w-]+$/.test(id)) return;
  if (redisAktif()) await redis([["HDEL", KEY, id]]).catch(() => null);
  if (blobAktif()) await del(`${PREFIX}${id}.json`).catch(() => null);
}
