import { NextResponse } from "next/server";
import { catatKunjungan, statistikAktif, sumberDari } from "@/lib/kunjungan";

// Batas sederhana per IP (per instance server) supaya penghitung tidak dibanjiri.
const jejak = new Map<string, number[]>();
function terlaluSering(ip: string) {
  const now = Date.now();
  const arr = (jejak.get(ip) ?? []).filter((t) => now - t < 60_000);
  arr.push(now);
  jejak.set(ip, arr);
  if (jejak.size > 5000) jejak.clear();
  return arr.length > 30;
}

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse/i;

export async function POST(req: Request) {
  if (!statistikAktif()) return new NextResponse(null, { status: 204 });
  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return new NextResponse(null, { status: 204 });
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "anon";
  if (terlaluSering(ip)) return new NextResponse(null, { status: 204 });

  let b: Record<string, unknown> = {};
  try {
    b = JSON.parse(await req.text());
  } catch {
    return new NextResponse(null, { status: 204 });
  }
  const path = String(b.path ?? "").split(/[?#]/)[0].slice(0, 160);
  const vid = String(b.vid ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 40);
  if (!path.startsWith("/") || /^\/(admin|api|_next)/.test(path) || !vid) return new NextResponse(null, { status: 204 });

  const perangkat = /Mobi|Android|iPhone/i.test(ua) ? (/iPad|Tablet/i.test(ua) ? "Tablet" : "HP") : /iPad|Tablet/i.test(ua) ? "Tablet" : "Laptop / PC";
  try {
    await catatKunjungan({ path, vid, sesiBaru: Boolean(b.baru), sumber: sumberDari(String(b.ref ?? "")), perangkat });
  } catch {
    /* statistik tidak boleh mengganggu pengunjung */
  }
  return new NextResponse(null, { status: 204 });
}
