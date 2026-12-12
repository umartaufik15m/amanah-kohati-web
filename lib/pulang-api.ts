import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { pulangSiap, pulangTerbuka } from "@/lib/pulang";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });

/** Halaman & API peserta: aktif bila PULANG_AKTIF=1, atau bila yang membuka admin (untuk uji coba). */
export async function gerbang() {
  if (!pulangSiap()) return json({ error: "Penyimpanan belum aktif." }, 503);
  if (!pulangTerbuka() && !(await isAdmin())) return json({ error: "Pendaftaran kepulangan belum dibuka." }, 404);
  return null;
}

const jejak = new Map<string, number[]>();
export function terlaluSering(key: string, maks: number, ms: number) {
  const now = Date.now();
  const arr = (jejak.get(key) ?? []).filter((t) => now - t < ms);
  arr.push(now);
  jejak.set(key, arr);
  if (jejak.size > 5000) jejak.clear();
  return arr.length > maks;
}
export const ipDari = (req: Request) => (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "anon";
