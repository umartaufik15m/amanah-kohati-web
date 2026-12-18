"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { FormAkunBaru, FormTiketAdmin } from "./FormAdmin";
import { BADKO_CABANG, PENGINAPAN, PENGINAPAN_LAIN, STATUS_PESERTA, STATUS_TIKET, TITIK_BERANGKAT, labelStatus } from "@/lib/pulang-data";

type Tiket = {
  dari: string;
  tujuan: string;
  tanggal: string;
  namaKtp: string;
  gelar: string;
  nik: string;
  catatan: string;
  status: string;
  alasan?: string;
  maskapai?: string;
  kodeBooking?: string;
  jadwal?: string;
  tanggalTetap?: string;
  tanggalLahir?: string;
  jam?: string;
  nomorPerjalanan?: string;
  modaTetap?: string;
  tujuanTetap?: string;
  catatanAdmin?: string;
};
type Baris = { wa: string; nama: string; badko: string; cabang: string; status: string; penginapan: string; kamar: string; dibuat: string; tiket: Tiket | null; kelompok?: string; diblokir?: boolean };

const IKON_STATUS: Record<string, string> = {
  "": "M8 12h8",
  Terdaftar: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0",
  Terverifikasi: "M5 12.5l4.5 4.5L19 7.5",
  Diproses: "M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4",
  "Tiket Terbit": "M3 9V6h18v3a3 3 0 0 0 0 6v3H3v-3a3 3 0 0 0 0-6zM14 6v12",
  Berangkat: "M3 11l9-7 9 7v9h-6v-6H9v6H3z",
  Ditolak: "M7 7l10 10M17 7L7 17",
  Batal: "M7 7l10 10M17 7L7 17",
};
const KET_STATUS: Record<string, string> = {
  "": "Belum mengisi tiket",
  Terdaftar: "Terdaftar · menunggu verifikasi admin",
  Terverifikasi: "Terverifikasi · data sudah dicek",
  Diproses: "Diproses · tiket sedang dipesan",
  "Tiket Terbit": "Tiket terbit · jadwal sudah pasti",
  Berangkat: "Sudah dipulangkan",
  Ditolak: "Ditolak",
  Batal: "Batal",
};
function StatusIkon({ s }: { s?: string }) {
  const k = s ?? "";
  return (
    <button type="button" className="pd-st" data-s={k || "belum"} aria-label={KET_STATUS[k] ?? labelStatus(k)}>
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={IKON_STATUS[k] ?? IKON_STATUS[""]} />
      </svg>
      <span className="pd-st__tip" role="tooltip">
        {KET_STATUS[k] ?? labelStatus(k)}
      </span>
    </button>
  );
}

const waSpasi = (wa: string) => {
  const n = "0" + wa.replace(/^62/, "");
  return n.replace(/^(\d{4})(\d{4})(\d+)$/, "$1 $2 $3");
};
const nikSpasi = (n: string) => (n.length >= 8 ? `${n.slice(0, 4)} •••• •••• ${n.slice(-4)}` : n);
const tujuanRingkas = (t: string) => t.split(",")[0].replace(/\s+[—–-]\s+/, " ").trim();

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
function Kalender({ tanggal, pilih, ubah }: { tanggal: string[]; pilih: string; ubah: (t: string) => void }) {
  const ada = new Set(tanggal);
  const awal = pilih || tanggal.find((t) => t >= new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)) || tanggal[tanggal.length - 1] || new Date().toISOString().slice(0, 10);
  const [blnPilih, setBln] = useState<string | null>(null);
  const bln = blnPilih ?? awal.slice(0, 7);
  const [y, m] = bln.split("-").map(Number);
  const hari1 = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const jml = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const geser = (d: number) => {
    const t = new Date(Date.UTC(y, m - 1 + d, 1));
    setBln(t.toISOString().slice(0, 7));
  };
  const sel: (string | null)[] = [...Array(hari1).fill(null), ...Array.from({ length: jml }, (_, i) => `${bln}-${String(i + 1).padStart(2, "0")}`)];
  return (
    <div className="pd-kal">
      <div className="pd-kal__h">
        <button onClick={() => geser(-1)} aria-label="Bulan sebelumnya">‹</button>
        <b>
          {BULAN[m - 1]} {y}
        </b>
        <button onClick={() => geser(1)} aria-label="Bulan berikutnya">›</button>
      </div>
      <div className="pd-kal__g">
        {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((h) => (
          <span key={h} className="pd-kal__hr">
            {h}
          </span>
        ))}
        {sel.map((d, i) =>
          d ? (
            <button key={d} disabled={!ada.has(d)} className={`${pilih === d ? "is-on" : ""} ${ada.has(d) ? "is-ada" : ""}`} onClick={() => ubah(pilih === d ? "" : d)} aria-pressed={pilih === d}>
              {Number(d.slice(8))}
            </button>
          ) : (
            <span key={"k" + i} />
          ),
        )}
      </div>
      <button className={`pd-kal__semua ${!pilih ? "is-on" : ""}`} onClick={() => ubah("")}>
        Semua tanggal
      </button>
    </div>
  );
}

type BarisBatang = { k: string; l: string; n: number; w: string; redup?: boolean; on?: boolean };
function Batang({ judul, ket, baris, pilih }: { judul: string; ket?: string; baris: BarisBatang[]; pilih?: (k: string) => void }) {
  const maks = Math.max(1, ...baris.map((b) => b.n));
  return (
    <div className="pd-batang">
      <div className="pd-batang__h">
        <h2>{judul}</h2>
        {ket && <span>{ket}</span>}
      </div>
      {baris.map((b) => {
        const isi = (
          <>
            <span className="pd-batang__l">
              {b.l}
              <b>{b.n}</b>
            </span>
            <span className="pd-batang__trek">
              <i style={{ width: `${(b.n / maks) * 100}%`, background: b.w }} />
            </span>
          </>
        );
        const kls = `pd-batang__b ${b.redup || b.n === 0 ? "is-redup" : ""} ${b.on ? "is-on" : ""}`;
        return pilih ? (
          <button key={b.k} className={kls} onClick={() => pilih(b.k)}>
            {isi}
          </button>
        ) : (
          <div key={b.k} className={kls}>
            {isi}
          </div>
        );
      })}
    </div>
  );
}

const KEL_LABEL: Record<string, string> = { amanah: "Tim Amanah", koalisi: "Koalisi" };
const dariSingkat = (id: string) => ({ pesawat: "Radin Inten", kapal: "Bakauheni", bus: "Rajabasa", travel: "Travel", lainnya: "Lainnya" })[id] ?? id;
const namaModa = (id: string) => ({ pesawat: "Pesawat", kapal: "Kapal", bus: "Bus", travel: "Travel", lainnya: "Lainnya" })[id] ?? id;
const tglPendek = (d: string) => (d ? new Date(d + "T00:00:00+07:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : "-");
const tglEfektif = (t: Tiket | null) => t?.tanggalTetap || t?.tanggal || "";
const modaEf = (t: Tiket | null) => t?.modaTetap || t?.dari || "";
const tujuanEf = (t: Tiket | null) => t?.tujuanTetap || t?.tujuan || "";
const MODA_NAMA: Record<string, string> = { pesawat: "Pesawat", kapal: "Kapal", bus: "Bus", travel: "Travel", lainnya: "Lainnya" };
const modaLaporan = (t: Tiket | null) => {
  if (!t) return "Belum isi tiket";
  const m = MODA_NAMA[modaEf(t)] ?? modaEf(t);
  const tuj = tujuanEf(t);
  const ganti = t.modaTetap && t.modaTetap !== t.dari ? ` (diajukan ${MODA_NAMA[t.dari] ?? t.dari})` : "";
  return `${m}${tuj ? ` (${tuj})` : ""}${ganti ? `,${ganti.replace(" (", " ").replace(")", "")}` : ""}`;
};
const urutLaporan = (a: Baris, b: Baris) => a.badko.localeCompare(b.badko) || a.cabang.localeCompare(b.cabang) || a.nama.localeCompare(b.nama);
const namaLaporan = (r: Baris) => r.tiket?.namaKtp || r.nama;
const modaSaja = (t: Tiket | null) => (t ? (MODA_NAMA[modaEf(t)] ?? modaEf(t)) : "Belum isi");
// jsPDF (Helvetica) hanya mendukung Latin-1: buang emoji & karakter lain agar tidak jadi simbol aneh
const latin1 = (v: string) => v.replace(/[\u2013\u2014]/g, "-").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[^\x20-\x7E\xA0-\xFF\n]/g, "").replace(/ {2,}/g, " ").trim();
const waTampil = (w: string) => "0" + w.slice(2);

async function post(body: unknown) {
  const r = await fetch("/api/admin/pulang", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Gagal.");
  return j;
}

const UBAH_KOSONG = { status: "", modaTetap: "", tujuanTetap: "", tanggalTetap: "", jam: "", maskapai: "", nomorPerjalanan: "", kodeBooking: "", jadwal: "", alasan: "", catatanAdmin: "" };
const F_KOSONG = { blokir: "", kelompok: "", q: "", dari: "", tujuan: "", tanggal: "", status: "", peserta: "", badko: "", cabang: "", penginapan: "", catatan: "" };

function unduh(nama: string, rows: (string | number)[][]) {
  const esc = (s: string | number) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  const csv = "﻿" + rows.map((r) => r.map(esc).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  a.click();
  URL.revokeObjectURL(url);
}
// Angka panjang (NIK, WA) ditulis sebagai teks agar tidak diubah Excel.
const teks = (s: string) => (s ? `="${s}"` : "");

export default function AdminPulang() {
  const [st, setSt] = useState<"muat" | "ok" | "mati" | "gagal">("muat");
  const [data, setData] = useState<Baris[]>([]);
  const [buka, setBuka] = useState(true);
  const [terbuka, setTerbuka] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [f, setF] = useState(F_KOSONG);
  const [pilih, setPilih] = useState<Set<string>>(new Set());
  const [ubah, setUbah] = useState(UBAH_KOSONG);
  const [pesan, setPesan] = useState("");
  const [pakaiNik, setPakaiNik] = useState(false);
  const [formAkun, setFormAkun] = useState(false);
  const [formTiket, setFormTiket] = useState<Baris | null>(null);
  const [urut, setUrut] = useState<"tanggal" | "nama" | "cabang" | "baru">("tanggal");
  const [info, setInfo] = useState({ aktif: true, judul: "", teks: "" });
  const kalRef = useRef<HTMLDetailsElement>(null);

  async function muat() {
    setSt("muat");
    try {
      const r = await fetch("/api/admin/pulang", { cache: "no-store" });
      const j = await r.json();
      if (j.aktif === false) return setSt("mati");
      if (!r.ok) throw new Error();
      setData(j.data);
      setBuka(j.buka);
      setTerbuka(j.terbuka);
      setLog(j.log);
      setInfo(j.info);
      setSt("ok");
    } catch {
      setSt("gagal");
    }
  }
  useEffect(() => {
    muat();
  }, []);


  const dasarTanpaTgl = useMemo(() => {
    const q = f.q.toLowerCase();
    return data.filter((r) => {
      const t = r.tiket;
      if (q && !`${r.nama} ${r.wa} ${waTampil(r.wa)} ${r.cabang} ${r.penginapan ?? ""} ${r.kamar ?? ""} ${t?.namaKtp ?? ""} ${t?.tujuan ?? ""} ${t?.tujuanTetap ?? ""} ${t?.kodeBooking ?? ""}`.toLowerCase().includes(q)) return false;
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
  }, [data, f.q, f.blokir, f.kelompok, f.peserta, f.badko, f.cabang, f.penginapan, f.catatan, f.dari, f.tujuan]);
  const dasar = useMemo(() => (f.tanggal ? dasarTanpaTgl.filter((r) => tglEfektif(r.tiket) === f.tanggal) : dasarTanpaTgl), [dasarTanpaTgl, f.tanggal]);

  const tampil = useMemo(() => {
    const out = dasar.filter((r) => (f.status === "__belum" ? !r.tiket : f.status === "__proses" ? r.tiket?.status === "Diproses" || r.tiket?.status === "Terverifikasi" : f.status === "__terbit" ? r.tiket?.status === "Tiket Terbit" || r.tiket?.status === "Berangkat" : !f.status || r.tiket?.status === f.status));
    const k = (r: Baris) =>
      urut === "nama" ? r.nama.toLowerCase() : urut === "cabang" ? `${r.badko}|${r.cabang}` : urut === "baru" ? r.dibuat : `${tglEfektif(r.tiket) || "9999"}|${r.tiket?.jam ?? ""}|${modaEf(r.tiket)}|${tujuanEf(r.tiket)}`;
    return out.sort((a, b) => (urut === "baru" ? k(b).localeCompare(k(a)) : k(a).localeCompare(k(b))));
  }, [dasar, f.status, urut]);

  const hitStatus = useMemo(() => {
    const c: Record<string, number> = { semua: dasar.length, __belum: 0 };
    for (const r of dasar) {
      if (r.tiket) c[r.tiket.status] = (c[r.tiket.status] ?? 0) + 1;
      else c.__belum++;
    }
    return c;
  }, [dasar]);

  const daftarTanggal = useMemo(() => {
    const m = new Map<string, Baris[]>();
    for (const r of dasarTanpaTgl) {
      const t = r.tiket;
      if (!t || (t.status !== "Tiket Terbit" && t.status !== "Berangkat")) continue;
      const k = tglEfektif(t);
      m.set(k, [...(m.get(k) ?? []), r]);
    }
    const kunci = (r: Baris) => `${r.badko}|${modaEf(r.tiket)}|${r.tiket?.status === "Berangkat" ? 1 : 0}|${r.nama}`;
    for (const v of m.values()) v.sort((a, b) => kunci(a).localeCompare(kunci(b)));
    return [...m.entries()].sort((a, b) => (a[0] || "9").localeCompare(b[0] || "9"));
  }, [dasarTanpaTgl]);


  const opsi = useMemo(() => {
    const hitung = (ambil: (r: Baris) => string | undefined, sumber: Baris[]) => {
      const m = new Map<string, number>();
      for (const r of sumber) {
        const k = ambil(r);
        if (k) m.set(k, (m.get(k) ?? 0) + 1);
      }
      return [...m.entries()];
    };
    return {
      tanggal: hitung((r) => tglEfektif(r.tiket) || undefined, data).sort((a, b) => a[0].localeCompare(b[0])),
      badko: hitung((r) => r.badko, data).sort((a, b) => a[0].localeCompare(b[0])),
      cabang: hitung((r) => r.cabang, f.badko ? data.filter((r) => r.badko === f.badko) : data).sort((a, b) => a[0].localeCompare(b[0])),
    };
  }, [data, f.badko]);

  const ringkas = useMemo(() => {
    const badko = new Set<string>(), cabang = new Set<string>();
    const peserta: Record<string, number> = {};
    const moda: Record<string, number> = { pesawat: 0, kapal: 0, bus: 0, travel: 0, lainnya: 0, belum: 0 };
    for (const r of data) {
      badko.add(r.badko);
      cabang.add(r.cabang);
      peserta[r.status] = (peserta[r.status] ?? 0) + 1;
      if (!r.tiket) moda.belum++;
      else if (r.tiket.status !== "Ditolak" && r.tiket.status !== "Batal") moda[modaEf(r.tiket)] = (moda[modaEf(r.tiket)] ?? 0) + 1;
    }
    const kel = { amanah: 0, koalisi: 0, __bukan: 0 } as Record<string, number>;
    for (const r of data) kel[r.kelompok || "__bukan"] = (kel[r.kelompok || "__bukan"] ?? 0) + 1;
    return { badko: badko.size, cabang: cabang.size, peserta, moda, kel };
  }, [data]);

  const angka = useMemo(() => {
    const c: Record<string, number> = { akun: data.length, tiket: 0 };
    for (const r of data) if (r.tiket) (c.tiket++, (c[r.tiket.status] = (c[r.tiket.status] ?? 0) + 1));
    return c;
  }, [data]);

  const target = () => (pilih.size ? [...pilih] : tampil.map((r) => r.wa));
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((v) => ({ ...v, [k]: e.target.value }));
  const semuaTerpilih = tampil.length > 0 && tampil.every((r) => pilih.has(r.wa));

  async function terapkan() {
    const was = [...pilih].filter((w) => data.find((r) => r.wa === w)?.tiket);
    if (!was.length) return setPesan("Pilih peserta yang sudah mengisi tiket.");
    const isi = Object.fromEntries(Object.entries(ubah).filter(([, v]) => v !== ""));
    if (!Object.keys(isi).length) return setPesan("Isi minimal satu kolom perubahan.");
    if (!confirm(`Terapkan perubahan ke ${was.length} peserta?`)) return;
    const j = await post({ aksi: "ubah", was, ubah: isi });
    setPesan(`${j.n} tiket diperbarui.`);
    setUbah(UBAH_KOSONG);
    muat();
  }

  async function ekspor() {
    const was = target();
    if (!was.length) return;
    if (!confirm(`Unduh ${was.length} data LENGKAP dengan NIK?\nKirim hanya ke kontak resmi maskapai, jangan ke grup WA.`)) return;
    const j = await post({ aksi: "ekspor", was });
    const rows: (string | number)[][] = [["No", "Sapaan", "Nama sesuai KTP", "Tanggal lahir", "NIK", "No WA", "Moda diajukan", "Tujuan diajukan", "Moda ditetapkan", "Tujuan ditetapkan", "Tanggal diajukan", "Tanggal pulang (ditetapkan)", "Jam (WIB)", "Cabang", "Badko", "Status peserta", "Penginapan", "Kamar", "Status tiket", "Maskapai/armada", "No. perjalanan", "Kode booking", "Keterangan", "Catatan peserta"]];
    (j.data as Baris[]).forEach((r, i) => {
      const t = r.tiket;
      rows.push([i + 1, t?.gelar ?? "", t?.namaKtp ?? r.nama, t?.tanggalLahir ?? "", teks(t?.nik ?? ""), teks(waTampil(r.wa)), t ? dariSingkat(t.dari) : "", t?.tujuan ?? "", t?.modaTetap ? dariSingkat(t.modaTetap) : "", t?.tujuanTetap ?? "", t?.tanggal ?? "", t?.tanggalTetap ?? "", t?.jam ?? "", r.cabang, r.badko, r.status, r.penginapan, r.kamar, labelStatus(t?.status) || "Belum isi", t?.maskapai ?? "", t?.nomorPerjalanan ?? "", t?.kodeBooking ?? "", t?.jadwal ?? "", t?.catatan ?? ""]);
    });
    unduh(`manifest-kepulangan-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    muat();
  }

  function eksporTanpaNik() {
    const pilihSet = new Set(target());
    const rows: (string | number)[][] = [["No", "Badko", "Cabang", "Nama", "Kelompok", "Moda", "Rute", "Tanggal diajukan", "Tanggal ditetapkan", "Catatan dari peserta"]];
    data
      .filter((r) => pilihSet.has(r.wa))
      .sort(urutLaporan)
      .forEach((r, i) => {
        const t = r.tiket;
        rows.push([i + 1, r.badko.replace(/^Kohati Badko /, ""), r.cabang.replace(/^Kohati (HMI )?Cabang /, ""), namaLaporan(r), KEL_LABEL[r.kelompok ?? ""] ?? "", modaSaja(t), t ? tujuanEf(t) : "", t?.tanggal ?? "", t?.tanggalTetap ?? "", t?.catatan ?? ""]);
      });
    unduh(`laporan-kepulangan-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  }

  async function eksporPdf(denganNik = false, perModa = false) {
    const pilihSet = new Set(target());
    let baris = tampil.filter((r) => pilihSet.has(r.wa)).sort(urutLaporan);
    if (!baris.length) return alert("Tidak ada data untuk diunduh.");
    if (denganNik) {
      if (!confirm(`Unduh PDF ${baris.length} peserta LENGKAP dengan NIK?\nKirim hanya ke pihak resmi (maskapai/armada), jangan ke grup WA.`)) return;
      const j = await post({ aksi: "ekspor", was: baris.map((r) => r.wa) });
      const nikMap = new Map((j.data as Baris[]).map((r) => [r.wa, r.tiket?.nik ?? ""]));
      baris = baris.map((r) => (r.tiket ? { ...r, tiket: { ...r.tiket, nik: nikMap.get(r.wa) ?? "" } } : r));
    }
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
    const moda = (id: string) => ({ pesawat: "Pesawat", kapal: "Kapal", bus: "Bus", travel: "Travel", lainnya: "Lainnya" })[id] ?? id;
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const W = doc.internal.pageSize.getWidth();
    const sekarang = new Date().toLocaleString("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
    const tg = (d?: string) => (d ? new Date(d + "T00:00:00+07:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "");
    const filterAktif = [
      f.tanggal && `Tanggal ${tglPendek(f.tanggal)}`,
      f.badko && f.badko.replace(/^Kohati /, ""),
      f.cabang && f.cabang.replace(/^Kohati (HMI )?/, ""),
      f.dari && `Moda ${({ pesawat: "Pesawat", kapal: "Kapal", bus: "Bus", travel: "Travel", lainnya: "Lainnya" } as Record<string, string>)[f.dari] ?? f.dari}`,
      f.status && `Status ${f.status.replace(/^__/, "")}`,
      f.peserta && `Peserta ${f.peserta}`,
      f.kelompok && (f.kelompok === "__bukan" ? "Belum ditandai" : KEL_LABEL[f.kelompok]),
      f.q && `Cari "${f.q}"`,
    ].filter(Boolean);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text(`${perModa ? "Laporan Transportasi Kepulangan" : denganNik ? "Manifest Kepulangan Peserta" : "Laporan Data Kepulangan Peserta"}${denganNik ? " (dengan NIK)" : ""}`, 14, 15);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(90);
    doc.text(`Munas KOHATI XXVI · Bandar Lampung · dicetak ${sekarang} WIB`, 14, 21);
    doc.text(filterAktif.length ? `Filter: ${filterAktif.join(" · ")}` : pilih.size ? `${pilih.size} peserta dipilih` : "Semua peserta", 14, 26);

    const hit = (fn: (r: Baris) => boolean) => baris.filter(fn).length;
    const aktif = (r: Baris) => !!r.tiket && r.tiket.status !== "Ditolak" && r.tiket.status !== "Batal";
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(30);
    doc.text("Kesimpulan", 14, 34);
    const mini = {
      theme: "grid" as const,
      styles: { fontSize: 8, cellPadding: 1.4, lineColor: [215, 222, 218] as [number, number, number], lineWidth: 0.1, textColor: [29, 43, 34] as [number, number, number] },
      headStyles: { fillColor: [241, 245, 240] as [number, number, number], textColor: [29, 43, 34] as [number, number, number], fontStyle: "bold" as const },
      columnStyles: { 1: { halign: "right" as const, cellWidth: 14 } },
    };
    const Y0 = 37;
    const kotak: { judul: string; rows: (string | number)[][]; lebar: number }[] = [
      {
        judul: "Peserta",
        lebar: 44,
        rows: [
          ["Total peserta", baris.length],
          ["Badko", new Set(baris.map((r) => r.badko)).size],
          ["Cabang", new Set(baris.map((r) => r.cabang)).size],
          ["Sudah isi tiket", hit((r) => !!r.tiket)],
          ["Belum isi tiket", hit((r) => !r.tiket)],
        ],
      },
      { judul: "Status peserta", lebar: 40, rows: STATUS_PESERTA.map((st) => [st, hit((r) => r.status === st)]) },
      { judul: "Moda pulang", lebar: 40, rows: TITIK_BERANGKAT.map((t) => [moda(t.id), hit((r) => aktif(r) && modaEf(r.tiket) === t.id)]) },
      { judul: "Status tiket", lebar: 46, rows: STATUS_TIKET.map((st) => [labelStatus(st), hit((r) => r.tiket?.status === st)]) },
    ];
    let x = 14;
    let bawah = Y0;
    for (const k of kotak) {
      autoTable(doc, { ...mini, startY: Y0, margin: { left: x }, tableWidth: k.lebar, head: [[k.judul, ""]], body: k.rows });
      bawah = Math.max(bawah, (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY);
      x += k.lebar + 4;
    }
    // jadwal per tanggal (tanggal ditetapkan, jika belum: diajukan)
    const perTgl = new Map<string, Record<string, number>>();
    for (const r of baris) {
      if (!aktif(r)) continue;
      const k = tglEfektif(r.tiket);
      const v = perTgl.get(k) ?? {};
      v[modaEf(r.tiket)] = (v[modaEf(r.tiket)] ?? 0) + 1;
      v.total = (v.total ?? 0) + 1;
      perTgl.set(k, v);
    }
    const tglRows = [...perTgl.entries()]
      .sort((p, q) => (p[0] || "9").localeCompare(q[0] || "9"))
      .map(([k, v]) => [k ? tg(k) : "Tanpa tanggal", ...TITIK_BERANGKAT.map((t) => v[t.id] || "-"), v.total]);
    const lebarTgl = W - 10 - x;
    autoTable(doc, {
      ...mini,
      startY: Y0,
      margin: { left: x, right: 10 },
      tableWidth: lebarTgl,
      head: [["Jadwal pulang", ...TITIK_BERANGKAT.map((t) => moda(t.id)), "Total"]],
      body: tglRows.length ? tglRows : [["Belum ada", "", "", "", "", "", ""]],
      columnStyles: Object.fromEntries([...TITIK_BERANGKAT.map((_, i) => [i + 1, { halign: "right" as const }]), [TITIK_BERANGKAT.length + 1, { halign: "right" as const, fontStyle: "bold" as const }]]),
    });
    bawah = Math.max(bawah, (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY);
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(110);
    doc.text("Moda & jadwal memakai yang ditetapkan admin; jika belum ditetapkan, memakai pengajuan peserta. Tiket ditolak/batal tidak dihitung.", 14, bawah + 4);
    const mulaiTabel = bawah + 9;

    const H = doc.internal.pageSize.getHeight();
    const kaki = () => {
      const n = doc.getNumberOfPages();
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(130);
      doc.text(`Halaman ${n}`, W - 10, H - 6, { align: "right" });
      doc.text(denganNik ? "RAHASIA · memuat NIK · hanya untuk pemesanan tiket, jangan disebarkan" : "Dokumen internal panitia · jangan disebarkan", 10, H - 6);
    };
    type Kol = { judul: string; lebar?: number; isi: (r: Baris, i: number) => string | number; tebal?: boolean; kanan?: boolean; tetap?: boolean };
    const tabel = (rows: Baris[], startY: number, tanpaModa: boolean) => {
      const kol: Kol[] = [
        { judul: "No", lebar: 9, isi: (_r, i) => i + 1, kanan: true },
        { judul: "Badko", lebar: denganNik ? 27 : 32, isi: (r) => latin1(r.badko.replace(/^Kohati Badko /, "")), tebal: true },
        { judul: "Cabang", lebar: 30, isi: (r) => latin1(r.cabang.replace(/^Kohati (HMI )?Cabang /, "")) },
        { judul: "Nama", lebar: 40, isi: (r) => latin1(namaLaporan(r)) },
        ...(denganNik ? [{ judul: "Tgl lahir", lebar: 22, isi: (r: Baris) => tg(r.tiket?.tanggalLahir) || "-" }, { judul: "NIK", lebar: 30, isi: (r: Baris) => r.tiket?.nik || "-" }] : []),
        ...(tanpaModa ? [] : [{ judul: "Moda", lebar: 17, isi: (r: Baris) => modaSaja(r.tiket) }]),
        { judul: "Rute", lebar: denganNik ? 30 : 40, isi: (r) => (r.tiket ? latin1(tujuanEf(r.tiket)) || "-" : "-") },
        { judul: "Tgl diajukan", lebar: 22, isi: (r) => tg(r.tiket?.tanggal) || "-" },
        { judul: "Tgl ditetapkan", lebar: 23, isi: (r) => (r.tiket?.tanggalTetap ? tg(r.tiket.tanggalTetap) : "Belum"), tetap: true },
        { judul: "Catatan dari peserta", isi: (r) => latin1(r.tiket?.catatan ?? "") || "-" },
      ];
      const iTetap = kol.findIndex((k) => k.tetap);
      autoTable(doc, {
        startY,
        head: [kol.map((k) => k.judul)],
        body: rows.map((r, i) => kol.map((k) => k.isi(r, i))),
        styles: { fontSize: 8.4, cellPadding: 1.8, valign: "top", lineColor: [215, 222, 218], lineWidth: 0.1, textColor: [29, 43, 34] },
        headStyles: { fillColor: [47, 122, 53], textColor: 255, fontStyle: "bold", fontSize: 8.6 },
        columnStyles: Object.fromEntries(kol.map((k, i) => [i, { ...(k.lebar ? { cellWidth: k.lebar } : {}), ...(k.tebal ? { fontStyle: "bold" as const } : {}), ...(k.kanan ? { halign: "right" as const } : {}) }])),
        didParseCell: (d) => {
          if (d.section !== "body") return;
          const rr = rows[d.row.index];
          const prev = rows[d.row.index - 1];
          if (prev && prev.badko !== rr.badko) {
            d.cell.styles.lineWidth = { top: 0.5, right: 0.1, bottom: 0.1, left: 0.1 };
            d.cell.styles.lineColor = [150, 170, 155];
          }
          let g = 0;
          for (let i = 1; i <= d.row.index; i++) if (rows[i].badko !== rows[i - 1].badko) g++;
          d.cell.styles.fillColor = g % 2 ? [241, 245, 240] : [255, 255, 255];
          if (d.column.index === iTetap && !rr.tiket?.tanggalTetap) d.cell.styles.textColor = [154, 122, 0];
        },
        margin: { left: 10, right: 10, bottom: 14 },
        didDrawPage: kaki,
      });
      return (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
    };

    if (!perModa) {
      tabel(baris, mulaiTabel, false);
    } else {
      const bagian: { judul: string; rows: Baris[] }[] = [
        ...TITIK_BERANGKAT.map((t) => ({ judul: moda(t.id), rows: baris.filter((r) => aktif(r) && modaEf(r.tiket) === t.id).sort(urutLaporan) })),
        { judul: "Belum isi tiket", rows: baris.filter((r) => !r.tiket).sort(urutLaporan) },
        { judul: "Ditolak / Batal", rows: baris.filter((r) => r.tiket && !aktif(r)).sort(urutLaporan) },
      ].filter((b) => b.rows.length);
      let y = mulaiTabel - 2;
      for (const b of bagian) {
        if (y > H - 45) {
          doc.addPage();
          y = 14;
        }
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(47, 122, 53);
        doc.text(`${b.judul.toUpperCase()}  ·  ${b.rows.length} orang`, 10, y + 5);
        y = tabel(b.rows, y + 8, true) + 9;
      }
    }
    doc.save(`${denganNik ? "manifest-nik" : "laporan"}${perModa ? "-transportasi" : ""}-kepulangan-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  async function resetPin(r: Baris) {
    const pin = prompt(`PIN baru (6 angka) untuk ${r.nama}:`);
    if (!pin) return;
    if (!/^\d{6}$/.test(pin)) return alert("PIN harus 6 angka.");
    await post({ aksi: "resetPin", was: [r.wa], pin });
    alert(`PIN ${r.nama} diganti. Kirimkan PIN baru lewat WA pribadi.`);
  }

  async function ubahKamar(r: Baris) {
    const nama = prompt(`Nama peserta:`, r.nama);
    if (nama === null) return;
    const wa = prompt(`Nomor WhatsApp (ubah kalau salah):`, waTampil(r.wa));
    if (wa === null) return;
    const cab = prompt(`Cabang (ketik sebagian nama untuk mengganti, kosongkan = tetap):\n${r.cabang}`, "");
    if (cab === null) return;
    let cabangBaru = r.cabang;
    if (cab.trim()) {
      const semuaCab = BADKO_CABANG.flatMap((b) => b.cabang);
      const q = cab.trim().toLowerCase();
      const cocok = semuaCab.filter((c) => c.toLowerCase() === q);
      const hasil = cocok.length ? cocok : semuaCab.filter((c) => c.toLowerCase().includes(q));
      if (hasil.length !== 1) return alert(hasil.length ? `Ada ${hasil.length} cabang yang cocok, ketik lebih lengkap:\n${hasil.slice(0, 8).join("\n")}` : "Cabang tidak ditemukan.");
      cabangBaru = hasil[0];
    }
    const daftar = [...PENGINAPAN, PENGINAPAN_LAIN];
    const inap = prompt(`Penginapan sekarang: ${r.penginapan}\n\n${daftar.map((x, i) => `${i + 1} = ${x}`).join("\n")}\n\nKetik nomornya (kosongkan = tidak diubah):`);
    if (inap === null) return;
    let pil = r.penginapan;
    let lain = "";
    if (inap.trim()) {
      pil = daftar[Number(inap) - 1];
      if (!pil) return alert("Pilihan penginapan tidak valid.");
      if (pil === PENGINAPAN_LAIN) {
        lain = prompt("Nama penginapan:") ?? "";
        if (!lain) return;
      }
    }
    const kamar = prompt(`Nomor kamar:`, r.kamar);
    if (kamar === null) return;
    const waBerubah = wa.replace(/\D/g, "") !== waTampil(r.wa).replace(/\D/g, "");
    if (waBerubah && !confirm(`Nomor WA diganti ke ${wa}. Peserta harus masuk dengan nomor baru. Lanjutkan?`)) return;
    try {
      await post({ aksi: "ubahAkun", was: [r.wa], nama, cabang: cabangBaru, waBaru: waBerubah ? wa : undefined, penginapan: pil, penginapanLain: lain, kamar });
      setPilih(new Set());
      muat();
    } catch (e) {
      alert((e as Error).message);
    }
  }

  async function simpanInfo() {
    await post({ aksi: "info", ...info });
    setPesan("Pengumuman disimpan. Peserta melihatnya setelah memuat ulang halaman.");
  }



  async function hapusNik() {
    if (!confirm("Hapus SEMUA NIK dari sistem? Tindakan ini tidak bisa dibatalkan. Lakukan setelah semua tiket terbit/perjalanan selesai.")) return;
    const j = await post({ aksi: "hapusNik" });
    setPesan(`NIK dihapus dari ${j.n} tiket.`);
    muat();
  }

  async function tandai(nilai: string) {
    if (!pilih.size) return;
    const label = nilai ? KEL_LABEL[nilai] : "tanpa tanda";
    if (!confirm(`Tandai ${pilih.size} peserta sebagai ${label}?`)) return;
    const j = await post({ aksi: "kelompok", was: [...pilih], nilai });
    setPesan(`${j.n} peserta ditandai: ${label}.`);
    muat();
  }

  async function ubahStatusPeserta(st: string) {
    if (!pilih.size || !st) return;
    if (!confirm(`Ubah status ${pilih.size} peserta menjadi ${st}?`)) return;
    const j = await post({ aksi: "statusPeserta", was: [...pilih], status: st });
    setPesan(`${j.n} peserta diubah menjadi ${st}.${j.gagal?.length ? ` Gagal: ${j.gagal.join(" ")}` : ""}`);
    muat();
  }

  async function simpanLahir(wa: string, tanggal: string) {
    try {
      await post({ aksi: "tanggalLahir", was: [wa], tanggal });
      setData((d) => d.map((x) => (x.wa === wa && x.tiket ? { ...x, tiket: { ...x.tiket, tanggalLahir: tanggal } } : x)));
      setPesan("Tanggal lahir disimpan.");
    } catch (e) {
      alert((e as Error).message);
    }
  }

  async function blokirSatu(r: Baris, nilai: boolean) {
    if (!confirm(nilai ? `Blokir akun ${r.nama}?` : `Buka blokir akun ${r.nama}?`)) return;
    await post({ aksi: "blokir", was: [r.wa], nilai });
    muat();
  }

  async function blokir(nilai: boolean) {
    if (!pilih.size) return;
    if (!confirm(nilai ? `Blokir ${pilih.size} akun? Mereka tidak bisa masuk lagi sampai blokir dibuka.` : `Buka blokir ${pilih.size} akun?`)) return;
    const j = await post({ aksi: "blokir", was: [...pilih], nilai });
    setPesan(`${j.n} akun ${nilai ? "diblokir" : "dibuka blokirnya"}.`);
    muat();
  }

  async function hapusPilih() {
    if (!pilih.size || !confirm(`Hapus ${pilih.size} akun beserta tiketnya? Tidak bisa dibatalkan.`)) return;
    await post({ aksi: "hapus", was: [...pilih] });
    setPilih(new Set());
    muat();
  }

  const TAB: [string, string][] = [
    ["", "Semua"],
    ["__belum", "Belum isi"],
    ["Terdaftar", "Menunggu verifikasi"],
    ["Terverifikasi", "Terverifikasi"],
    ["Diproses", "Diproses"],
    ["Tiket Terbit", "Tiket terbit"],
    ["Berangkat", "Sudah dipulangkan"],
    ["Ditolak", "Ditolak"],
    ["Batal", "Batal"],
  ];
  const ALUR: [string, string, string][] = [
    ["Terdaftar", "Menunggu verifikasi", "#e2b33c"],
    ["Terverifikasi", "Terverifikasi", "#9bb7ea"],
    ["Diproses", "Diproses", "#3b7be0"],
    ["Tiket Terbit", "Tiket terbit", "#4caf50"],
    ["Berangkat", "Dipulangkan", "#1f5d2a"],
  ];
  const selesai = (angka["Tiket Terbit"] ?? 0) + (angka["Berangkat"] ?? 0);
  const nFilter = [f.badko, f.cabang, f.dari, f.tujuan, f.peserta, f.penginapan, f.blokir, f.catatan, f.kelompok && f.kelompok !== "amanah" ? f.kelompok : ""].filter(Boolean).length;
  const hitTgl = (() => {
    const m = new Map<string, number>();
    for (const r of dasarTanpaTgl) {
      const k = tglEfektif(r.tiket);
      if (k) m.set(k, (m.get(k) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  })();
  const nTab = (k: string) => (k === "" ? hitStatus.semua : (hitStatus[k] ?? 0));
  const persen = (n: number) => (angka.akun ? Math.round((n / angka.akun) * 100) : 0);

  return (
    <div className="pd-body" id="kepulangan">
      {st === "mati" && <p className="pd-alert">Penyimpanan belum aktif. Hubungkan Upstash for Redis di Vercel (Storage), lalu Redeploy.</p>}
      {st === "gagal" && <p className="pd-alert pd-alert--err">Gagal memuat data. Coba muat ulang.</p>}
      {st === "muat" && !data.length && <p className="pd-muted">Memuat data…</p>}

      {(st === "ok" || data.length > 0) && (
        <>
          {!terbuka && <p className="pd-alert">Halaman /pulang masih tersembunyi untuk umum. Tambahkan env <b>PULANG_AKTIF = 1</b> di Vercel lalu Redeploy.</p>}

          <div className="pd-kepala">
            <div>
              <h1 className="pd-judul1">Ringkasan pemulangan</h1>
              <span className={`pd-statusbuka ${buka ? "is-on" : ""}`}>
                <i /> Pendaftaran akun {buka ? "dibuka" : "ditutup"}
              </span>
            </div>
            <div className="pd-kepala__r">
              <button className="pd-ikonbtn" onClick={muat} disabled={st === "muat"} title="Muat ulang" aria-label="Muat ulang">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={st === "muat" ? "pd-putar" : ""}><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" /></svg>
              </button>
              <a href="/pulang" target="_blank" className="pd-btn2">
                Buka /pulang <span aria-hidden="true">↗</span>
              </a>
              <button className="pd-btn2 pd-btn2--hijau" onClick={() => setFormAkun(true)}>
                <span aria-hidden="true">+</span> Tambah peserta
              </button>
            </div>
          </div>

          <section className="pd-atas">
            <div className="pd-total">
              <span>Total peserta</span>
              <b>{angka.akun}</b>
              <p>
                {angka.tiket} sudah isi tiket · {angka.akun - angka.tiket} belum
              </p>
              <div className="pd-total__sel">
                <span>Tiket selesai</span>
                <strong>
                  {selesai} dari {angka.akun} · {persen(selesai)}%
                </strong>
              </div>
              <div className="pd-total__bar">
                <i style={{ width: `${persen(selesai)}%` }} />
              </div>
            </div>
            <div className="pd-alur">
              <div className="pd-alur__h">
                <h2>Alur tiket</h2>
                <span>Klik tahap untuk memfilter</span>
              </div>
              <div className="pd-alur__isi">
                {ALUR.map(([k, l, w], i) => (
                  <Fragment key={k}>
                    {i > 0 && <span className="pd-alur__pan" aria-hidden="true">›</span>}
                    <button className={`pd-alur__c ${f.status === k ? "is-on" : ""}`} style={{ ["--w" as string]: w }} onClick={() => setF((v) => ({ ...v, status: v.status === k ? "" : k }))}>
                      <b>{angka[k] ?? 0}</b>
                      <span>{l}</span>
                      <small>{persen(angka[k] ?? 0)}%</small>
                    </button>
                  </Fragment>
                ))}
              </div>
              <div className="pd-alur__kaki">
                <button onClick={() => setF((v) => ({ ...v, status: v.status === "Ditolak" ? "" : "Ditolak" }))}>
                  <b className="is-merah">{(angka["Ditolak"] ?? 0) + (angka["Batal"] ?? 0)}</b> ditolak/batal
                </button>
                <button onClick={() => setF((v) => ({ ...v, status: v.status === "__belum" ? "" : "__belum" }))}>
                  <b>{angka.akun - angka.tiket}</b> belum isi
                </button>
              </div>
            </div>
          </section>

          <section className="pd-ringkas2">
            <Batang
              judul="Kelompok"
              ket="hanya admin"
              baris={[
                { k: "amanah", l: "Tim Amanah", n: ringkas.kel.amanah ?? 0, w: "#2f7a35", on: f.kelompok === "amanah" },
                { k: "koalisi", l: "Koalisi", n: ringkas.kel.koalisi ?? 0, w: "#b23a6a", on: f.kelompok === "koalisi" },
                { k: "__bukan", l: "Belum ditandai", n: ringkas.kel.__bukan ?? 0, w: "#9aa5ae", redup: true, on: f.kelompok === "__bukan" },
              ]}
              pilih={(k) => setF((v) => ({ ...v, kelompok: v.kelompok === k ? "" : k }))}
            />
            <Batang
              judul="Asal peserta"
              baris={[
                { k: "cabang", l: "Cabang", n: ringkas.cabang, w: "#3b7be0" },
                { k: "badko", l: "Badko", n: ringkas.badko, w: "#3b7be0" },
              ]}
            />
            <Batang
              judul="Status peserta"
              baris={STATUS_PESERTA.map((x) => ({ k: x, l: x, n: ringkas.peserta[x] ?? 0, w: "#3b7be0", on: f.peserta === x })).sort((x, y) => y.n - x.n)}
              pilih={(k) => setF((v) => ({ ...v, peserta: v.peserta === k ? "" : k }))}
            />
            <Batang
              judul="Moda pulang"
              ket="tanpa ditolak/batal"
              baris={[
                ...(
                  [
                    ["pesawat", "Pesawat"],
                    ["kapal", "Kapal"],
                    ["bus", "Bus"],
                    ["travel", "Travel"],
                    ["lainnya", "Lainnya"],
                  ] as const
                )
                  .map(([k, l]) => ({ k: k as string, l, n: ringkas.moda[k] ?? 0, w: "#2f7a35", on: f.dari === k }))
                  .sort((x, y) => y.n - x.n),
                { k: "__belum", l: "Belum isi", n: ringkas.moda.belum, w: "#9aa5ae", redup: true, on: f.status === "__belum" },
              ]}
              pilih={(k) => (k === "__belum" ? setF((v) => ({ ...v, status: v.status === k ? "" : k })) : setF((v) => ({ ...v, dari: v.dari === k ? "" : k })))}
            />
          </section>

          {data.length > 0 && (
            <details className="pd-card pd-det pd-jadwal">
              <summary>
                <b className="pd-jadwal__judul">
                  <span className="pd-jadwal__ikon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" /><path d="M14 6v2M14 11v2M14 16v2" /></svg>
                  </span>
                  Jadwal pulang per tanggal
                </b>
                <span className="pd-muted">{daftarTanggal.length ? `${daftarTanggal.length} tanggal` : "belum ada"}</span>
              </summary>
              <p className="pd-muted" style={{ margin: "0 0 10px" }}>
                Hanya tiket yang sudah terbit. Yang sudah dipulangkan dicoret.
              </p>
              {!daftarTanggal.length && <p className="pd-muted pd-kosong2">Belum ada tiket yang terbit.</p>}
              <div className="pd-jdw">
                {daftarTanggal.map(([tg, rows]) => (
                  <section key={tg || "kosong"} className="pd-jdw__hari">
                    <h3>
                      {tg ? new Date(tg + "T00:00:00+07:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }) : "Tanpa tanggal"}
                      <span>
                        {rows.length} orang
                        {rows.some((r) => r.tiket?.status === "Berangkat") && ` · ${rows.filter((r) => r.tiket?.status === "Berangkat").length} sudah pulang`}
                      </span>
                    </h3>
                    <table>
                      <thead>
                        <tr>
                          <th>Nama</th>
                          <th>Cabang</th>
                          <th>Moda</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r, i) => (
                          <Fragment key={r.wa}>
                          {(i === 0 || rows[i - 1].badko !== r.badko) && (
                            <tr className="pd-jdw__badko">
                              <td colSpan={3}>{r.badko.replace(/^Kohati Badko /, "Badko ")}</td>
                            </tr>
                          )}
                          <tr className={r.tiket?.status === "Berangkat" ? "is-pulang" : ""}>
                            <td>
                              {r.tiket?.status === "Berangkat" && (
                                <span className="pd-jdw__cek" aria-label="Sudah pulang">
                                  ✓
                                </span>
                              )}
                              {r.tiket?.namaKtp || r.nama}
                            </td>
                            <td>{r.cabang.replace(/^Kohati (HMI )?Cabang /, "")}</td>
                            <td>{namaModa(modaEf(r.tiket))}</td>
                          </tr>
                          </Fragment>
                        ))}
                      </tbody>
                    </table>
                  </section>
                ))}
              </div>
            </details>
          )}

          <div className="pd-kepala pd-kepala--psrt">
            <h2 className="pd-judul1">Peserta</h2>
            <div className="pd-kepala__alat">
            <label className={`pd-amanah2 ${f.kelompok === "amanah" ? "is-on" : ""}`} title="Tampilkan hanya peserta yang ditandai Tim Amanah">
              <input type="checkbox" role="switch" checked={f.kelompok === "amanah"} onChange={(e) => setF((v) => ({ ...v, kelompok: e.target.checked ? "amanah" : "" }))} />
              <i aria-hidden="true" />
              Hanya Tim Amanah
              {f.kelompok === "amanah" && (
                <em>
                  {ringkas.kel.amanah ?? 0}/{angka.akun}
                </em>
              )}
            </label>
            <label className="pd-cari pd-cari--atas">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <input placeholder="Cari nama, kota, kamar" value={f.q} onChange={set("q")} />
            </label>
            </div>
          </div>

          <section className="pd-card pd-card--data">
            <div className="pd-stik" role="tablist" aria-label="Status tiket">
              {TAB.map(([k, l]) => (
                <button key={k || "semua"} role="tab" aria-selected={f.status === k} data-st={k || "semua"} className={`${f.status === k ? "is-on" : ""} ${nTab(k) === 0 && f.status !== k ? "is-nol" : ""}`} onClick={() => setF((v) => ({ ...v, status: k }))}>
                  {l} <span>{nTab(k)}</span>
                </button>
              ))}
            </div>

            <div className="pd-tglbar">
              <span className="pd-tglbar__l">Tanggal pulang</span>
              <button className={`pd-tglbar__semua ${!f.tanggal ? "is-on" : ""}`} onClick={() => setF((v) => ({ ...v, tanggal: "" }))}>
                Semua
              </button>
              <div className="pd-tglbar__isi">
                {hitTgl.map(([k], i) => {
                  const d = new Date(k + "T00:00:00+07:00");
                  const blnBaru = i === 0 || hitTgl[i - 1][0].slice(0, 7) !== k.slice(0, 7);
                  return (
                    <Fragment key={k}>
                      {blnBaru && <span className="pd-tglbar__bln">{d.toLocaleDateString("id-ID", { month: "short" })}</span>}
                      <button className={`pd-hari ${f.tanggal === k ? "is-on" : ""}`} onClick={() => setF((v) => ({ ...v, tanggal: v.tanggal === k ? "" : k }))} aria-pressed={f.tanggal === k} title={d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}>
                        <small>{d.toLocaleDateString("id-ID", { weekday: "short" })}</small>
                        <b>{d.getDate()}</b>
                      </button>
                    </Fragment>
                  );
                })}
              </div>
              <details className="pd-kalpop" ref={kalRef}>
                <summary aria-label="Buka kalender" title="Buka kalender">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
                </summary>
                <Kalender
                  tanggal={hitTgl.map(([k]) => k)}
                  pilih={f.tanggal}
                  ubah={(t) => {
                    setF((v) => ({ ...v, tanggal: t }));
                    kalRef.current?.removeAttribute("open");
                  }}
                />
              </details>
            </div>

            <div className="pd-alat">
              <span className="pd-jml">
                <b>{tampil.length}</b> peserta
                {f.status && (
                  <button className="pd-pil" onClick={() => setF((v) => ({ ...v, status: "" }))} aria-label="Hapus filter status">
                    {TAB.find(([k]) => k === f.status)?.[1]} <i>×</i>
                  </button>
                )}
                {f.tanggal && (
                  <button className="pd-pil" onClick={() => setF((v) => ({ ...v, tanggal: "" }))} aria-label="Hapus filter tanggal">
                    {new Date(f.tanggal + "T00:00:00+07:00").toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" })} <i>×</i>
                  </button>
                )}
                {nFilter > 0 && (
                  <span className="pd-pil pd-pil--abu">+{nFilter} filter</span>
                )}
                {Object.values(f).some(Boolean) && (
                  <button className="pd-link" onClick={() => setF(F_KOSONG)}>
                    Reset
                  </button>
                )}
              </span>
              <div className="pd-alat__r">
                <label className="pd-urut">
                  <select value={urut} onChange={(e) => setUrut(e.target.value as typeof urut)} aria-label="Urutkan">
                    <option value="tanggal">Urut: tanggal pulang</option>
                    <option value="nama">Urut: nama</option>
                    <option value="cabang">Urut: badko & cabang</option>
                    <option value="baru">Urut: daftar terbaru</option>
                  </select>
                </label>
                <details className="pd-dd">
                  <summary>
                    Filter{nFilter > 0 && <em>{nFilter}</em>} <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                  </summary>
                  <div className="pd-dd__isi pd-dd__isi--filter">
                  <select value={f.badko} onChange={(e) => setF((v) => ({ ...v, badko: e.target.value, cabang: "" }))} aria-label="Badko">
                    <option value="">Semua badko</option>
                    {opsi.badko.map(([k, n]) => (
                      <option key={k} value={k}>
                        {k.replace(/^Kohati Badko /, "")} ({n})
                      </option>
                    ))}
                  </select>
                  <select value={f.cabang} onChange={set("cabang")} aria-label="Cabang">
                    <option value="">Semua cabang</option>
                    {opsi.cabang.map(([k, n]) => (
                      <option key={k} value={k}>
                        {k.replace(/^Kohati (HMI )?Cabang /, "")} ({n})
                      </option>
                    ))}
                  </select>
                  <select value={f.dari} onChange={set("dari")} aria-label="Titik berangkat">
                    <option value="">Semua moda</option>
                    {TITIK_BERANGKAT.map((t) => (
                      <option key={t.id} value={t.id}>
                        {dariSingkat(t.id)}
                      </option>
                    ))}
                  </select>
                  <select value={f.kelompok} onChange={set("kelompok")} aria-label="Kelompok">
                    <option value="">Semua kelompok</option>
                    <option value="amanah">Tim Amanah</option>
                    <option value="koalisi">Koalisi</option>
                    <option value="__bukan">Belum ditandai</option>
                  </select>
                  <input placeholder="Tujuan (mis. CGK)" value={f.tujuan} onChange={set("tujuan")} />
                  <select value={f.peserta} onChange={set("peserta")}>
                    <option value="">Semua status peserta</option>
                    {STATUS_PESERTA.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <select value={f.penginapan} onChange={set("penginapan")}>
                    <option value="">Semua penginapan</option>
                    {PENGINAPAN.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                    <option value={PENGINAPAN_LAIN}>Lainnya</option>
                  </select>
                  <label>
                    <input type="checkbox" checked={!!f.blokir} onChange={(e) => setF((v) => ({ ...v, blokir: e.target.checked ? "1" : "" }))} /> Hanya akun diblokir
                  </label>
                  <label>
                    <input type="checkbox" checked={!!f.catatan} onChange={(e) => setF((v) => ({ ...v, catatan: e.target.checked ? "1" : "" }))} /> Ada catatan peserta
                  </label>
                  </div>
                </details>
                <details className="pd-dd">
                  <summary>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg> Unduh <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                  </summary>
                  <div className="pd-dd__isi">
                    <button onClick={() => eksporPdf(pakaiNik, false)}>
                      PDF ({pilih.size || tampil.length})
                    </button>
                    <button onClick={eksporTanpaNik}>Laporan CSV</button>
                    <button onClick={ekspor}>Manifest + NIK ({pilih.size || tampil.length})</button>
                    <label>
                      <input type="checkbox" checked={pakaiNik} onChange={(e) => setPakaiNik(e.target.checked)} /> Sertakan NIK di PDF
                    </label>
                  </div>
                </details>
                <button className="pd-transport" onClick={() => eksporPdf(pakaiNik, true)}>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg> PDF transportasi
                </button>
              </div>
            </div>

            {pesan && <p className="pd-ok">{pesan}</p>}

            <div className="pd-scroll pd-scroll--tabel">
              <table className="pd-tabel pd-tabel--v2">
                <thead>
                  <tr>
                    <th className="pd-cek">
                      <input type="checkbox" checked={semuaTerpilih} onChange={() => setPilih(semuaTerpilih ? new Set() : new Set(tampil.map((r) => r.wa)))} aria-label="Pilih semua yang ditampilkan" />
                    </th>
                    <th>Peserta</th>
                    <th>Asal</th>
                    <th>Perjalanan</th>
                    <th>Penginapan</th>
                    <th className="pd-th-aksi">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {tampil.map((r) => {
                    const t = r.tiket;
                    const ditetapkan = !!t && (!!t.modaTetap || !!t.tujuanTetap);
                    return (
                      <tr key={r.wa} className={pilih.has(r.wa) ? "is-pilih" : ""} data-s={t?.status ?? "belum"}>
                        <td className="pd-cek">
                          <input
                            type="checkbox"
                            checked={pilih.has(r.wa)}
                            onChange={() =>
                              setPilih((s) => {
                                const n = new Set(s);
                                n.has(r.wa) ? n.delete(r.wa) : n.add(r.wa);
                                return n;
                              })
                            }
                          />
                        </td>
                        <td>
                          <div className="pd-psrt">
                            <StatusIkon s={t?.status} />
                            <div className="pd-psrt__isi">
                              <b className={`pd-psrt__nama ${r.kelompok ? `pd-nama--${r.kelompok}` : ""} ${r.diblokir ? "pd-nama--blokir" : ""}`} title={r.diblokir ? "Diblokir" : r.kelompok ? KEL_LABEL[r.kelompok] : undefined}>
                                {t ? `${t.gelar} ${t.namaKtp}`.trim() : r.nama}
                              </b>
                              <div className="pd-psrt__baris">
                                <a href={`https://wa.me/${r.wa}`} target="_blank" rel="noopener noreferrer">
                                  {waSpasi(r.wa)}
                                </a>
                                <em className="pd-tag">{r.status}</em>
                                {r.diblokir && <em className="pd-tag pd-tag--blokir">Diblokir</em>}
                              </div>
                              {t && (
                                <div className="pd-psrt__baris">
                                  <span>Lahir</span>
                                  <input
                                    type="date"
                                    className={`pd-lahir ${t.tanggalLahir ? "is-isi" : ""}`}
                                    defaultValue={t.tanggalLahir ?? ""}
                                    min="1940-01-01"
                                    max="2015-12-31"
                                    title="Klik untuk mengisi tanggal lahir"
                                    onBlur={(e) => e.target.value !== (t.tanggalLahir ?? "") && simpanLahir(r.wa, e.target.value)}
                                    onChange={(e) => e.target.value && e.target.value.length === 10 && simpanLahir(r.wa, e.target.value)}
                                  />
                                </div>
                              )}
                              {t?.nik && <div className="pd-psrt__nik">NIK {nikSpasi(t.nik)}</div>}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="pd-sel">
                            <b>{r.cabang.replace(/^Kohati (HMI )?Cabang /, "")}</b>
                            <span>{r.badko.replace(/^Kohati Badko /, "Badko ")}</span>
                          </div>
                        </td>
                        <td>
                          {t ? (
                            <div className="pd-jln">
                              <div className={ditetapkan ? "pd-rute is-tetap" : "pd-rute"}>
                                <small>
                                  {ditetapkan && (
                                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                                  )}
                                  {ditetapkan ? "Rute ditetapkan" : "Rute diajukan"}
                                </small>
                                <b>
                                  {dariSingkat(modaEf(t))} <i>→</i> {tujuanRingkas(tujuanEf(t)) || "-"}
                                </b>
                              </div>
                              {(ditetapkan || t.catatan) && (
                                <div className="pd-riwayat">
                                  <strong>{ditetapkan ? "Riwayat pengajuan" : "Catatan peserta"}</strong>
                                  {ditetapkan && (
                                    <p>
                                      Diajukan: {dariSingkat(t.dari)} → {tujuanRingkas(t.tujuan) || "-"}
                                      {t.tanggal && `, ${tglPendek(t.tanggal)}`}
                                    </p>
                                  )}
                                  {t.catatan && <p className={ditetapkan ? "pd-riwayat__cat" : ""}>“{t.catatan}”</p>}
                                </div>
                              )}
                              {!ditetapkan && t.tanggal && <span className="pd-jln__aju">Diajukan {tglPendek(t.tanggal)}</span>}
                              {t.tanggalTetap ? (
                                <span className={t.status === "Berangkat" ? "pd-tetap" : "pd-akan"}>
                                  {t.status === "Berangkat" ? "✓ Sudah dipulangkan" : "Akan dipulangkan"} {tglPendek(t.tanggalTetap)}
                                  {t.jam && ` · ${t.jam.replace(":", ".")}`}
                                </span>
                              ) : (
                                <span className="pd-belumtetap">Tanggal pulang belum ditetapkan</span>
                              )}
                              {(t.maskapai || t.nomorPerjalanan || t.kodeBooking) && <span className="pd-jln__aju">{[t.maskapai, t.nomorPerjalanan, t.kodeBooking].filter(Boolean).join(" · ")}</span>}
                            </div>
                          ) : (
                            <span className="pd-muted">Belum isi tiket</span>
                          )}
                        </td>
                        <td>
                          <div className="pd-sel">
                            <b>{r.penginapan}</b>
                            <span>{r.kamar ? `Kamar ${r.kamar}` : "–"}</span>
                          </div>
                        </td>
                        <td className="pd-aksi">
                          <div className="pd-aksi__in">
                            <button className={t ? "" : "pd-aksi--isi"} onClick={() => setFormTiket(r)}>
                              {t ? "Tiket" : "Isi tiket"}
                            </button>
                            <button onClick={() => ubahKamar(r)}>Edit</button>
                            <details className="pd-titik">
                              <summary aria-label="Aksi lain">•••</summary>
                              <div>
                                <button onClick={() => resetPin(r)}>Reset PIN</button>
                                <button onClick={() => blokirSatu(r, !r.diblokir)}>{r.diblokir ? "Buka blokir" : "Blokir akun"}</button>
                              </div>
                            </details>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!tampil.length && <p className="pd-kosong">Tidak ada data untuk filter ini.</p>}
            </div>
          </section>

          {pilih.size > 0 && (
            <div className="pd-massal2" role="region" aria-label="Ubah peserta terpilih">
              <div className="pd-massal2__h">
                <div className="pd-massal2__n">
                  <i>{pilih.size}</i>
                  <b>peserta dipilih</b>
                  <button className="pd-massal2__batal" onClick={() => setPilih(new Set())}>
                    Batal pilih
                  </button>
                </div>
                <div className="pd-massal2__aksi">
                  <span>Tandai</span>
                  <button className="is-hijau" onClick={() => tandai("amanah")}>Tim Amanah</button>
                  <button className="is-pink" onClick={() => tandai("koalisi")}>Koalisi</button>
                  <button onClick={() => tandai("")}>Hapus tanda</button>
                  <em aria-hidden="true" />
                  <button onClick={() => blokir(true)}>Blokir</button>
                  <button onClick={() => blokir(false)}>Buka blokir</button>
                  <button className="is-merah" onClick={hapusPilih}>Hapus akun</button>
                </div>
              </div>

              <div className="pd-massal2__isi">
                <div className="pd-massal2__grup">
                  <h3>Status</h3>
                  <label>
                    Ubah status ke
                    <select value={ubah.status} onChange={(e) => setUbah((v) => ({ ...v, status: e.target.value }))}>
                      <option value="">Tidak diubah</option>
                      {STATUS_TIKET.map((s) => (
                        <option key={s} value={s}>
                          {labelStatus(s)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Alasan ditolak atau batal
                    <input placeholder="Wajib jika ditolak/batal" value={ubah.alasan} onChange={(e) => setUbah((v) => ({ ...v, alasan: e.target.value }))} />
                  </label>
                  <label>
                    Status peserta
                    <select
                      value=""
                      onChange={(e) => {
                        ubahStatusPeserta(e.target.value);
                        e.target.value = "";
                      }}
                    >
                      <option value="">Tidak diubah</option>
                      {STATUS_PESERTA.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="pd-massal2__grup pd-massal2__grup--lebar">
                  <h3>Kepulangan yang ditetapkan</h3>
                  <div className="pd-massal2__g4">
                    <label>
                      Moda
                      <select value={ubah.modaTetap} onChange={(e) => setUbah((v) => ({ ...v, modaTetap: e.target.value }))}>
                        <option value="">Sesuai pengajuan</option>
                        {TITIK_BERANGKAT.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Tujuan
                      <input placeholder="Sesuai pengajuan" value={ubah.tujuanTetap} onChange={(e) => setUbah((v) => ({ ...v, tujuanTetap: e.target.value }))} />
                    </label>
                    <label>
                      Tanggal pulang
                      <input type="date" value={ubah.tanggalTetap} onChange={(e) => setUbah((v) => ({ ...v, tanggalTetap: e.target.value }))} />
                    </label>
                    <label>
                      Jam (WIB)
                      <input type="time" value={ubah.jam} onChange={(e) => setUbah((v) => ({ ...v, jam: e.target.value }))} />
                    </label>
                    <label>
                      Maskapai / armada
                      <input placeholder="Contoh: Garuda" value={ubah.maskapai} onChange={(e) => setUbah((v) => ({ ...v, maskapai: e.target.value }))} />
                    </label>
                    <label>
                      No. penerbangan / kapal / bus
                      <input placeholder="Contoh: GA 123" value={ubah.nomorPerjalanan} onChange={(e) => setUbah((v) => ({ ...v, nomorPerjalanan: e.target.value }))} />
                    </label>
                    <label className="pd-massal2__dua">
                      Kode booking
                      <input placeholder="Contoh: ABC123" value={ubah.kodeBooking} onChange={(e) => setUbah((v) => ({ ...v, kodeBooking: e.target.value }))} />
                    </label>
                  </div>
                </div>
                <label className="pd-massal2__info">
                  Info untuk peserta
                  <input placeholder="Titik kumpul, jam berangkat dari asrama, dll. Tampil di dashboard peserta" value={ubah.catatanAdmin} onChange={(e) => setUbah((v) => ({ ...v, catatanAdmin: e.target.value }))} />
                </label>
              </div>

              <div className="pd-massal2__kaki">
                <span>Kolom yang dikosongkan tidak akan diubah.</span>
                <div>
                  <button className="pd-massal2__reset" onClick={() => setUbah(UBAH_KOSONG)}>
                    Reset
                  </button>
                  <button className="pd-massal2__ok" onClick={terapkan}>
                    Terapkan ke {pilih.size} peserta
                  </button>
                </div>
              </div>
            </div>
          )}

          <section className="pd-grid2">
            <details className="pd-card pd-det">
              <summary>
                <b>Pengumuman di akun peserta</b>
                <span className="pd-muted">{info.aktif ? "Tampil" : "Dimatikan"}</span>
              </summary>
              <div className="pd-form">
                <label className="pd-cekbox">
                  <input type="checkbox" checked={info.aktif} onChange={(e) => setInfo((v) => ({ ...v, aktif: e.target.checked }))} /> Tampilkan di akun peserta
                </label>
                <input value={info.judul} onChange={(e) => setInfo((v) => ({ ...v, judul: e.target.value }))} placeholder="Judul" maxLength={80} />
                <textarea rows={8} value={info.teks} onChange={(e) => setInfo((v) => ({ ...v, teks: e.target.value }))} placeholder="Isi pengumuman. Pisahkan paragraf dengan baris kosong. **teks** untuk tebal." />
                <button className="pd-btn" onClick={simpanInfo}>
                  Simpan pengumuman
                </button>
              </div>
            </details>

            <details className="pd-card pd-det">
              <summary>
                <b>Pengaturan & keamanan data</b>
                <span className="pd-muted">Pendaftaran {buka ? "dibuka" : "ditutup"}</span>
              </summary>
              <div className="pd-form">
                <button
                  className="pd-btn pd-btn--ghost"
                  onClick={async () => {
                    await post({ aksi: "buka", buka: !buka });
                    muat();
                  }}
                >
                  {buka ? "Tutup pendaftaran akun baru" : "Buka pendaftaran akun baru"}
                </button>
                <p className="pd-muted">Unduhan manifest dengan NIK dan perubahan status tercatat di log. Setelah semua peserta berangkat, hapus NIK dari sistem.</p>
                <button className="pd-btn pd-btn--merah" onClick={hapusNik}>
                  Hapus semua NIK
                </button>
                <b className="pd-sub">Log aktivitas</b>
                <ul className="pd-log">
                  {log.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              </div>
            </details>
          </section>
        </>
      )}
      {formAkun && <FormAkunBaru kirim={post} tutup={() => setFormAkun(false)} selesai={muat} />}
      {formTiket && <FormTiketAdmin wa={formTiket.wa} nama={formTiket.nama} awal={formTiket.tiket} kirim={post} tutup={() => setFormTiket(null)} selesai={muat} />}
    </div>
  );
}
