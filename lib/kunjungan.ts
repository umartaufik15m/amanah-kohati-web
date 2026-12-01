import { berita } from "@/app/data";

/**
 * Statistik kunjungan sederhana, disimpan di Redis (Upstash, lewat Vercel Marketplace).
 * Sengaja tidak memakai Vercel Blob supaya kuota operasi Blob tetap aman untuk berita & aspirasi.
 */
const URL_REDIS = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
const P = "ak:";

export const statistikAktif = () => Boolean(URL_REDIS && TOKEN);

type Cmd = (string | number)[];
async function pipeline(cmds: Cmd[]): Promise<unknown[]> {
  const r = await fetch(`${URL_REDIS}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Redis ${r.status}`);
  const j = (await r.json()) as { result?: unknown; error?: string }[];
  return j.map((x) => x.result);
}

/** Tanggal (YYYY-MM-DD) menurut WIB. */
export const tanggalWib = (ms = Date.now()) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 10);

export function sumberDari(ref: string): string {
  if (!ref) return "Langsung / tautan";
  let host = "";
  try {
    host = new URL(ref).hostname.replace(/^www\./, "");
  } catch {
    return "Lainnya";
  }
  if (host.includes("amanahkohati")) return "";
  if (/instagram/.test(host)) return "Instagram";
  if (/whatsapp|wa\.me/.test(host)) return "WhatsApp";
  if (/facebook|fb\.|messenger/.test(host)) return "Facebook";
  if (/tiktok/.test(host)) return "TikTok";
  if (/(^|\.)t\.co$|twitter|x\.com/.test(host)) return "X / Twitter";
  if (/google/.test(host)) return "Google";
  if (/youtube/.test(host)) return "YouTube";
  if (/bing|yahoo|duckduckgo/.test(host)) return "Mesin pencari lain";
  if (/rmol|beritaopini|opini/.test(host)) return "Media online";
  return host.slice(0, 40);
}

export async function catatKunjungan(o: { path: string; vid: string; sesiBaru: boolean; sumber: string; perangkat: string }) {
  const d = tanggalWib();
  const cmds: Cmd[] = [
    ["INCR", `${P}pv`],
    ["INCR", `${P}pv:${d}`],
    ["PFADD", `${P}uv`, o.vid],
    ["PFADD", `${P}uv:${d}`, o.vid],
    ["HINCRBY", `${P}hal`, o.path, 1],
  ];
  if (o.sesiBaru) {
    cmds.push(["INCR", `${P}sesi`], ["HINCRBY", `${P}perangkat`, o.perangkat, 1]);
    if (o.sumber) cmds.push(["HINCRBY", `${P}sumber`, o.sumber, 1]);
  }
  await pipeline(cmds);
}

const judulHalaman = (path: string) => {
  if (path === "/") return "Beranda";
  const m = path.match(/^\/berita\/([^/]+)/);
  if (m) {
    const b = berita.find((x) => x.slug === m[1]);
    return b ? `Berita: ${b.judul}` : `Berita: ${m[1].replace(/-/g, " ")}`;
  }
  return path;
};

const keDaftar = (h: unknown) => {
  const arr = Array.isArray(h) ? (h as string[]) : [];
  const out: { nama: string; jumlah: number }[] = [];
  for (let i = 0; i < arr.length; i += 2) out.push({ nama: arr[i], jumlah: Number(arr[i + 1]) || 0 });
  return out.sort((a, b) => b.jumlah - a.jumlah);
};

export type Statistik = {
  total: number;
  unik: number;
  sesi: number;
  harian: { tanggal: string; kunjungan: number; pengunjung: number }[];
  halaman: { path: string; nama: string; jumlah: number }[];
  sumber: { nama: string; jumlah: number }[];
  perangkat: { nama: string; jumlah: number }[];
};

export async function getStatistik(hari = 30): Promise<Statistik> {
  const now = Date.now();
  const tgl = Array.from({ length: hari }, (_, i) => tanggalWib(now - (hari - 1 - i) * 86_400_000));
  const res = await pipeline([
    ["GET", `${P}pv`],
    ["PFCOUNT", `${P}uv`],
    ["GET", `${P}sesi`],
    ["MGET", ...tgl.map((d) => `${P}pv:${d}`)],
    ...tgl.map((d): Cmd => ["PFCOUNT", `${P}uv:${d}`]),
    ["HGETALL", `${P}hal`],
    ["HGETALL", `${P}sumber`],
    ["HGETALL", `${P}perangkat`],
  ]);
  const pv = (res[3] as (string | null)[]) ?? [];
  const uv = res.slice(4, 4 + hari) as number[];
  const [hal, sumber, perangkat] = res.slice(4 + hari);
  return {
    total: Number(res[0]) || 0,
    unik: Number(res[1]) || 0,
    sesi: Number(res[2]) || 0,
    harian: tgl.map((d, i) => ({ tanggal: d, kunjungan: Number(pv[i]) || 0, pengunjung: Number(uv[i]) || 0 })),
    halaman: keDaftar(hal).map((x) => ({ path: x.nama, nama: judulHalaman(x.nama), jumlah: x.jumlah })),
    sumber: keDaftar(sumber),
    perangkat: keDaftar(perangkat),
  };
}
