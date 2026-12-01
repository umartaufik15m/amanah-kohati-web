import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { getStatistik, statistikAktif } from "@/lib/kunjungan";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  if (!statistikAktif()) return NextResponse.json({ aktif: false });
  try {
    return NextResponse.json({ aktif: true, data: await getStatistik(30) });
  } catch {
    return NextResponse.json({ aktif: true, error: "Gagal membaca statistik." }, { status: 500 });
  }
}
