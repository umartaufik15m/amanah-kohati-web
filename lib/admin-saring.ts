// Filter data peserta yang dipakai bersama oleh dashboard admin dan halaman laporan.
import { PENGINAPAN_LAIN } from "@/lib/pulang-data";

export type TiketA = {
  dari: string;
  tujuan: string;
  tanggal: string;
  namaKtp: string;
  gelar: string;
  nik: string;
  catatan: string;
  status: string;
  tanggalTetap?: string;
  modaTetap?: string;
  tujuanTetap?: string;
  [k: string]: unknown;
};
export type BarisA = { wa: string; nama: string; badko: string; cabang: string; status: string; penginapan: string; kamar: string; tiket: TiketA | null; kelompok?: string; diblokir?: boolean };

export const FILTER_KOSONG = { blokir: "", kelompok: "", q: "", dari: "", tujuan: "", tanggal: "", status: "", peserta: "", badko: "", cabang: "", penginapan: "", catatan: "" };
export type Filter = typeof FILTER_KOSONG;

export const modaEf = (t: TiketA | null) => t?.modaTetap || t?.dari || "";
export const tujuanEf = (t: TiketA | null) => t?.tujuanTetap || t?.tujuan || "";
export const tglEfektif = (t: TiketA | null) => t?.tanggalTetap || t?.tanggal || "";
const waTampil = (w: string) => "0" + w.slice(2);

/** Semua filter kecuali status tiket dan tanggal. */
export function saring<T extends BarisA>(data: T[], f: Filter): T[] {
  const q = f.q.toLowerCase();
  return data.filter((r) => {
    const t = r.tiket;
    if (q && !`${r.nama} ${r.wa} ${waTampil(r.wa)} ${r.cabang} ${r.penginapan ?? ""} ${r.kamar ?? ""} ${t?.namaKtp ?? ""} ${t?.tujuan ?? ""} ${t?.tujuanTetap ?? ""} ${(t?.kodeBooking as string) ?? ""}`.toLowerCase().includes(q)) return false;
    if (f.blokir && !r.diblokir) return false;
    if (f.kelompok && (f.kelompok === "__bukan" ? !!r.kelompok : r.kelompok !== f.kelompok)) return false;
    if (f.peserta && r.status !== f.peserta) return false;
    if (f.badko && r.badko !== f.badko) return false;
    if (f.cabang && r.cabang !== f.cabang) return false;
    if (f.penginapan && (f.penginapan === PENGINAPAN_LAIN ? !r.penginapan.startsWith(PENGINAPAN_LAIN) : r.penginapan !== f.penginapan)) return false;
    if (f.catatan && !t?.catatan) return false;
    if (f.dari && modaEf(t) !== f.dari) return false;
    if (f.tujuan && !tujuanEf(t).toLowerCase().includes(f.tujuan.toLowerCase())) return false;
    return true;
  });
}

const MODA: Record<string, string> = { pesawat: "Pesawat", kapal: "Kapal", bus: "Bus", travel: "Travel", lainnya: "Lainnya" };

/** Ringkasan filter yang aktif untuk ditulis di laporan (tanpa status tiket). */
export function labelFilter(f: Filter): string {
  const b: string[] = [];
  if (f.kelompok) b.push(f.kelompok === "amanah" ? "Tim Amanah" : f.kelompok === "koalisi" ? "Koalisi" : "Belum ditandai");
  if (f.badko) b.push(f.badko.replace(/^Kohati Badko /, "Badko "));
  if (f.cabang) b.push(f.cabang.replace(/^Kohati (HMI )?Cabang /, "Cabang "));
  if (f.dari) b.push(MODA[f.dari] ?? f.dari);
  if (f.tanggal) b.push(new Date(f.tanggal + "T00:00:00+07:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" }));
  if (f.peserta) b.push(f.peserta);
  if (f.penginapan) b.push(f.penginapan);
  if (f.tujuan) b.push(`Tujuan "${f.tujuan}"`);
  if (f.q) b.push(`Cari "${f.q}"`);
  if (f.catatan) b.push("Ada catatan");
  if (f.blokir) b.push("Akun diblokir");
  return b.join(" · ");
}

export function filterDariParams(sp: Record<string, string | string[] | undefined>): Filter {
  const f = { ...FILTER_KOSONG };
  for (const k of Object.keys(f) as (keyof Filter)[]) {
    const v = sp[k];
    if (typeof v === "string") f[k] = v.slice(0, 120);
  }
  return f;
}
