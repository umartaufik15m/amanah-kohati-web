"use client";

import { useEffect, useMemo, useState } from "react";
import { type BarisA, type Filter, labelFilter, modaEf, saring, tglEfektif } from "@/lib/admin-saring";

const MODA: [string, string][] = [
  ["pesawat", "Pesawat"],
  ["kapal", "Kapal"],
  ["bus", "Bus"],
  ["travel", "Travel"],
  ["lainnya", "Lainnya"],
];
const namaModa = (k: string) => MODA.find(([m]) => m === k)?.[1] ?? k;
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

  const ST4: [string, string, string, string[]][] = [
    ["terdaftar", "Terdaftar", "#e2b33c", ["Terdaftar", "Terverifikasi"]],
    ["diproses", "Diproses", "#3b7be0", ["Diproses"]],
    ["terbit", "Tiket terbit", "#4caf50", ["Tiket Terbit"]],
    ["pulang", "Sudah pulang", "#1f5d2a", ["Berangkat"]],
  ];
  const st4 = (s: string) => ST4.find(([, , , a]) => a.includes(s));

  const aktif = peserta.filter((r) => r.tiket && r.tiket.status !== "Ditolak" && r.tiket.status !== "Batal");
  const belum = peserta.filter((r) => !r.tiket).length;
  const gagal = peserta.length - aktif.length - belum;
  const jml = (k: string) => aktif.filter((r) => st4(r.tiket!.status)?.[0] === k).length;
  const perModa = (k: string) => aktif.filter((r) => modaEf(r.tiket) === k).length;
  const pilihan = moda ? aktif.filter((r) => modaEf(r.tiket) === moda) : aktif;
  const kunci = (r: BarisA) => `${r.badko}|${r.cabang}|${modaEf(r.tiket)}|${r.tiket?.namaKtp ?? r.nama}`;
  const perTgl = new Map<string, BarisA[]>();
  for (const r of pilihan) {
    const k = tglEfektif(r.tiket);
    perTgl.set(k, [...(perTgl.get(k) ?? []), r]);
  }
  const grup = [...perTgl.entries()].sort((x, y) => (x[0] || "9").localeCompare(y[0] || "9")).map(([k, v]) => [k, v.sort((x, y) => kunci(x).localeCompare(kunci(y)))] as const);

  if (galat) return <p className="lp-pesan">{galat}</p>;
  if (!data) return <p className="lp-pesan">Memuat laporan…</p>;
  const label = labelFilter(f);

  return (
    <main className="lp">
      <div className="lp-alat">
        <button onClick={() => window.print()}>Cetak / simpan PDF</button>
      </div>

      <header className="lp-kepala">
        <h1>Laporan Jadwal Kepulangan</h1>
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
        <div className="lp-bar" role="img" aria-label="Sebaran status tiket">
          {ST4.filter(([k]) => jml(k) > 0).map(([k, l, w]) => (
            <i key={k} style={{ flexGrow: jml(k), background: w }} title={`${l}: ${jml(k)}`} />
          ))}
        </div>
        <div className="lp-kartu">
          {ST4.map(([k, l, w]) => (
            <div key={k}>
              <span>
                <i style={{ background: w }} /> {l}
              </span>
              <b>{jml(k)}</b>
            </div>
          ))}
        </div>
        <p className="lp-ket">
          {[belum ? `${belum} belum isi tiket` : "", gagal ? `${gagal} ditolak/batal` : ""].filter(Boolean).join(" · ") || "Semua peserta sudah mengisi tiket."}
          {belum || gagal ? " (tidak masuk daftar)." : ""}
        </p>
      </section>

      <section className="lp-sec">
        <h2>
          Jadwal per tanggal <small>{pilihan.length} peserta</small>
        </h2>
        <div className="lp-tab" role="tablist">
          <button role="tab" aria-selected={!moda} className={!moda ? "is-on" : ""} onClick={() => setModa("")}>
            Semua <span>{aktif.length}</span>
          </button>
          {MODA.map(([k, l]) => (
            <button key={k} role="tab" aria-selected={moda === k} className={moda === k ? "is-on" : ""} disabled={!perModa(k)} onClick={() => setModa(k)}>
              {l} <span>{perModa(k)}</span>
            </button>
          ))}
        </div>

        {grup.map(([tg, rows]) => (
          <div key={tg || "kosong"} className="lp-hari">
            <h3>
              {tg ? new Date(tg + "T00:00:00+07:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "Tanpa tanggal"}
              <span>
                {rows.length} orang
                {ST4.map(([k, l]) => {
                  const x = rows.filter((r) => st4(r.tiket!.status)?.[0] === k).length;
                  return x ? ` · ${x} ${l.toLowerCase()}` : "";
                })}
              </span>
            </h3>
            <table className="lp-tabel">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Nama</th>
                  <th>Badko</th>
                  <th>Cabang</th>
                  <th>Moda</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const s4 = st4(r.tiket!.status);
                  return (
                    <tr key={r.wa} className={s4?.[0] === "pulang" ? "is-pulang" : ""}>
                      <td className="lp-no">{i + 1}</td>
                      <td>
                        <b>{r.tiket!.namaKtp || r.nama}</b>
                      </td>
                      <td>{r.badko.replace(/^Kohati /, "")}</td>
                      <td>{singkatCabang(r.cabang)}</td>
                      <td>{namaModa(modaEf(r.tiket))}</td>
                      <td>
                        <span className="lp-st" data-s4={s4?.[0]}>
                          {s4?.[1]}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
        {!grup.length && <p className="lp-ket">Tidak ada peserta untuk pilihan ini.</p>}
        <p className="lp-ket">Tanggal memakai yang ditetapkan admin; jika belum, tanggal yang diajukan peserta. Urut per badko, cabang, lalu moda.</p>
      </section>
    </main>
  );
}
