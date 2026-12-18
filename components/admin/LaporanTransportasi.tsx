"use client";

import { useEffect, useMemo, useState } from "react";
import { labelStatus } from "@/lib/pulang-data";
import { type BarisA, type Filter, labelFilter, modaEf, saring, tglEfektif, tujuanEf } from "@/lib/admin-saring";

const MODA: [string, string][] = [
  ["pesawat", "Pesawat"],
  ["kapal", "Kapal"],
  ["bus", "Bus"],
  ["travel", "Travel"],
  ["lainnya", "Lainnya"],
];
const namaModa = (k: string) => MODA.find(([m]) => m === k)?.[1] ?? k;
const tglPendek = (d?: string) => (d ? new Date(d + "T00:00:00+07:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : "");
const singkatBadko = (b: string) => b.replace(/^Kohati Badko /, "");
const singkatCabang = (c: string) => c.replace(/^Kohati (HMI )?Cabang /, "");

export default function LaporanTransportasi({ f }: { f: Filter }) {
  const [data, setData] = useState<BarisA[] | null>(null);
  const [galat, setGalat] = useState("");
  const [moda, setModa] = useState("");
  const [dicetak] = useState(() => new Date());

  useEffect(() => {
    fetch("/api/admin/pulang", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => (j.data ? setData(j.data) : setGalat(j.error || "Gagal memuat data.")))
      .catch(() => setGalat("Gagal memuat data."));
  }, []);

  const peserta = useMemo(() => {
    if (!data) return [];
    const d = saring(data, f);
    return f.tanggal ? d.filter((r) => tglEfektif(r.tiket) === f.tanggal) : d;
  }, [data, f]);

  const hit = useMemo(() => {
    const c: Record<string, number> = { belum: 0 };
    for (const r of peserta) {
      if (!r.tiket) c.belum++;
      else c[r.tiket.status] = (c[r.tiket.status] ?? 0) + 1;
    }
    return c;
  }, [peserta]);
  const n = (k: string) => hit[k] ?? 0;
  const proses = n("Terdaftar") + n("Terverifikasi") + n("Diproses");
  const gagal = n("Ditolak") + n("Batal");

  const daftar = useMemo(
    () =>
      peserta
        .filter((r) => r.tiket && r.tiket.status !== "Ditolak" && r.tiket.status !== "Batal")
        .sort((a, b) => `${a.badko}|${a.cabang}|${a.tiket?.namaKtp}`.localeCompare(`${b.badko}|${b.cabang}|${b.tiket?.namaKtp}`)),
    [peserta],
  );
  const perModa = (k: string) => daftar.filter((r) => modaEf(r.tiket) === k).length;
  const tampil = moda ? daftar.filter((r) => modaEf(r.tiket) === moda) : daftar;

  if (galat) return <p className="lp-pesan">{galat}</p>;
  if (!data) return <p className="lp-pesan">Memuat laporan…</p>;

  const label = labelFilter(f);
  const seg: [string, number, string][] = [
    ["Belum isi tiket", hit.belum, "#9aa3ab"],
    ["Sedang diproses", proses, "#3b7be0"],
    ["Tiket terbit", n("Tiket Terbit"), "#4caf50"],
    ["Sudah pulang", n("Berangkat"), "#1f5d2a"],
    ["Ditolak/batal", gagal, "#d9534f"],
  ];

  return (
    <main className="lp">
      <div className="lp-alat">
        <button onClick={() => window.print()}>Cetak / simpan PDF</button>
      </div>

      <header className="lp-kepala">
        <h1>Laporan Transportasi Kepulangan</h1>
        <div className="lp-kepala__sub">
          <span>Munas KOHATI XXVI · Bandar Lampung</span>
          <span>
            Dicetak {dicetak.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}, {dicetak.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB
          </span>
        </div>
        <span className="lp-filter">
          {label ? `Filter: ${label}` : "Semua peserta"} · {peserta.length} peserta
        </span>
      </header>

      <section className="lp-sec">
        <h2>Posisi tiket peserta</h2>
        <div className="lp-bar" role="img" aria-label="Sebaran posisi tiket">
          {seg
            .filter(([, v]) => v > 0)
            .map(([l, v, w]) => (
              <i key={l} style={{ flexGrow: v, background: w }} title={`${l}: ${v}`} />
            ))}
        </div>
        <div className="lp-kartu">
          <div>
            <span>
              <i style={{ background: "#9aa3ab" }} /> Belum isi tiket
            </span>
            <b>{hit.belum}</b>
            <p>Peserta belum mengajukan</p>
          </div>
          <div>
            <span>
              <i style={{ background: "#3b7be0" }} /> Sedang diproses
            </span>
            <b>{proses}</b>
            <p>
              {n("Terdaftar")} terdaftar · {n("Terverifikasi")} terverifikasi · {n("Diproses")} diproses
            </p>
          </div>
          <div>
            <span>
              <i style={{ background: "#4caf50" }} /> Tiket terbit
            </span>
            <b>{n("Tiket Terbit")}</b>
            <p>Siap berangkat</p>
          </div>
          <div>
            <span>
              <i style={{ background: "#1f5d2a" }} /> Sudah pulang
            </span>
            <b>{n("Berangkat")}</b>
            <p>Sudah dipulangkan</p>
          </div>
        </div>
        <p className="lp-ket">
          {gagal > 0 ? `Tidak dihitung dalam alur: ${n("Ditolak")} ditolak, ${n("Batal")} batal (merah di bar). ` : ""}
          {hit.belum ? `${hit.belum} dari ${peserta.length} peserta belum mengisi tiket.` : `Semua ${peserta.length} peserta sudah mengisi tiket.`}
        </p>
      </section>

      <section className="lp-sec">
        <h2>
          Daftar peserta <small>{tampil.length} peserta</small>
        </h2>
        <div className="lp-tab" role="tablist">
          <button role="tab" aria-selected={!moda} className={!moda ? "is-on" : ""} onClick={() => setModa("")}>
            Semua <span>{daftar.length}</span>
          </button>
          {MODA.map(([k, l]) => (
            <button key={k} role="tab" aria-selected={moda === k} className={moda === k ? "is-on" : ""} disabled={!perModa(k)} onClick={() => setModa(k)}>
              {l} <span>{perModa(k)}</span>
            </button>
          ))}
        </div>
        <table className="lp-tabel">
          <thead>
            <tr>
              <th>No</th>
              <th>Nama</th>
              <th>Rute</th>
              <th>Diajukan → ditetapkan</th>
              <th>Status</th>
              <th>Moda</th>
              <th>Catatan</th>
            </tr>
          </thead>
          <tbody>
            {tampil.map((r, i) => {
              const t = r.tiket!;
              return (
                <tr key={r.wa}>
                  <td className="lp-no">{i + 1}</td>
                  <td>
                    <b>{t.namaKtp || r.nama}</b>
                    <small>
                      {singkatBadko(r.badko)} · {singkatCabang(r.cabang)}
                    </small>
                  </td>
                  <td>{tujuanEf(t) || "–"}</td>
                  <td className="lp-tgl">
                    {tglPendek(t.tanggal)}
                    {t.tanggalTetap && (
                      <>
                        {" "}
                        <i>→</i> <b>{tglPendek(t.tanggalTetap)}</b>
                      </>
                    )}
                  </td>
                  <td>
                    <span className="lp-st" data-s={t.status}>
                      {labelStatus(t.status)}
                    </span>
                  </td>
                  <td>{namaModa(modaEf(t))}</td>
                  <td className="lp-cat">{t.catatan || "–"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!tampil.length && <p className="lp-ket">Tidak ada peserta untuk pilihan ini.</p>}
        <p className="lp-ket">Ditolak dan batal tidak masuk daftar. Urut per badko, lalu cabang dan nama.</p>
      </section>
    </main>
  );
}
