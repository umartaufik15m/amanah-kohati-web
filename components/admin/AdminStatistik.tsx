"use client";

import { useEffect, useState } from "react";
import type { Statistik } from "@/lib/kunjungan";

const angka = (n: number) => n.toLocaleString("id-ID");
const tglPendek = (d: string) =>
  new Date(d + "T00:00:00+07:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });
const tglPanjang = (d: string) =>
  new Date(d + "T00:00:00+07:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Jakarta" });

function Daftar({ judul, isi, maks = 8 }: { judul: string; isi: { nama: string; jumlah: number }[]; maks?: number }) {
  const atas = isi.slice(0, maks);
  const puncak = Math.max(1, ...atas.map((x) => x.jumlah));
  const total = isi.reduce((s, x) => s + x.jumlah, 0) || 1;
  return (
    <div className="stat-list">
      <h3>{judul}</h3>
      {atas.length === 0 && <p className="admin__muted">Belum ada data.</p>}
      <ul>
        {atas.map((x) => (
          <li key={x.nama} title={`${x.nama}: ${angka(x.jumlah)} (${Math.round((x.jumlah / total) * 100)}%)`}>
            <span className="stat-list__nama">{x.nama}</span>
            <span className="stat-list__nilai">{angka(x.jumlah)}</span>
            <span className="stat-list__bar" style={{ width: `${(x.jumlah / puncak) * 100}%` }} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Grafik({ harian }: { harian: Statistik["harian"] }) {
  const [aktif, setAktif] = useState<number | null>(null);
  const W = 600, H = 170, pad = 4;
  const maks = Math.max(1, ...harian.map((h) => h.kunjungan));
  const lebar = W / harian.length;
  const pilih = aktif ?? harian.length - 1;
  const h = harian[pilih];
  return (
    <div className="stat-chart">
      <p className="stat-chart__info" aria-live="polite">
        <b>{tglPanjang(h.tanggal)}</b> · {angka(h.kunjungan)} kunjungan · {angka(h.pengunjung)} pengunjung
      </p>
      <svg viewBox={`0 0 ${W} ${H + 22}`} role="img" aria-label="Grafik kunjungan harian 30 hari terakhir" onMouseLeave={() => setAktif(null)}>
        <line x1="0" x2={W} y1={H} y2={H} className="stat-chart__axis" />
        <line x1="0" x2={W} y1={pad} y2={pad} className="stat-chart__grid" />
        <text x={W} y={pad + 12} textAnchor="end" className="stat-chart__lbl">{angka(maks)}</text>
        {harian.map((d, i) => {
          const tinggi = d.kunjungan ? Math.max(3, ((H - pad) * d.kunjungan) / maks) : 0;
          const x = i * lebar + 1;
          const w = lebar - 2;
          const r = Math.min(4, w / 2, tinggi);
          const y = H - tinggi;
          return (
            <g key={d.tanggal} onMouseEnter={() => setAktif(i)} onClick={() => setAktif(i)}>
              <rect x={i * lebar} y={0} width={lebar} height={H} fill="transparent" />
              {tinggi > 0 && (
                <path
                  className={`stat-chart__bar${i === pilih ? " is-on" : ""}`}
                  d={`M${x},${H} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${H} Z`}
                />
              )}
            </g>
          );
        })}
        {[0, Math.floor(harian.length / 2), harian.length - 1].map((i) => (
          <text key={i} x={i * lebar + lebar / 2} y={H + 16} textAnchor={i === 0 ? "start" : i === harian.length - 1 ? "end" : "middle"} className="stat-chart__lbl">
            {tglPendek(harian[i].tanggal)}
          </text>
        ))}
      </svg>
    </div>
  );
}

/** Kartu statistik kunjungan website di halaman admin. */
export default function AdminStatistik() {
  const [data, setData] = useState<Statistik | null>(null);
  const [status, setStatus] = useState<"muat" | "ok" | "mati" | "gagal">("muat");

  async function muat() {
    setStatus("muat");
    try {
      const r = await fetch("/api/admin/statistik", { cache: "no-store" });
      const j = await r.json();
      if (j.aktif === false) return setStatus("mati");
      if (!r.ok || !j.data) return setStatus("gagal");
      setData(j.data);
      setStatus("ok");
    } catch {
      setStatus("gagal");
    }
  }
  useEffect(() => {
    muat();
  }, []);

  function unduhCsv() {
    if (!data) return;
    const rows = [["Tanggal", "Kunjungan", "Pengunjung unik"], ...data.harian.map((h) => [h.tanggal, h.kunjungan, h.pengunjung])];
    const url = URL.createObjectURL(new Blob(["﻿" + rows.map((r) => r.join(",")).join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `statistik-amanahkohati-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const hariIni = data?.harian[data.harian.length - 1];
  const tujuh = data?.harian.slice(-7).reduce((s, h) => s + h.kunjungan, 0) ?? 0;

  return (
    <section className="admin__card" id="statistik">
      <div className="admin__head">
        <h2>Statistik Kunjungan</h2>
        <div className="admin__item-actions">
          <button onClick={muat} disabled={status === "muat"}>{status === "muat" ? "Memuat…" : "Muat ulang"}</button>
          {data && <button onClick={unduhCsv}>Unduh CSV</button>}
        </div>
      </div>

      {status === "mati" && (
        <div className="admin__warn">
          Statistik belum aktif. Di Vercel buka proyek ini → <b>Storage</b> → <b>Create Database</b> → pilih <b>Upstash for Redis</b> (paket Free), hubungkan ke
          proyek, lalu <b>Redeploy</b>. Setelah itu kunjungan mulai tercatat otomatis.
        </div>
      )}
      {status === "gagal" && <p className="admin__err">Statistik gagal dimuat. Coba muat ulang sebentar lagi.</p>}

      {data && (
        <>
          <div className="stat-tiles">
            <div><span>Hari ini</span><b>{angka(hariIni?.kunjungan ?? 0)}</b><small>{angka(hariIni?.pengunjung ?? 0)} pengunjung</small></div>
            <div><span>7 hari terakhir</span><b>{angka(tujuh)}</b><small>kunjungan halaman</small></div>
            <div><span>Total kunjungan</span><b>{angka(data.total)}</b><small>sejak dicatat</small></div>
            <div><span>Pengunjung unik</span><b>{angka(data.unik)}</b><small>perkiraan, per perangkat</small></div>
          </div>
          <h3 className="stat-sub">Kunjungan harian, 30 hari terakhir</h3>
          <Grafik harian={data.harian} />
          <div className="stat-grid">
            <Daftar judul="Halaman paling sering dibuka" isi={data.halaman} />
            <Daftar judul="Datang dari mana" isi={data.sumber} />
            <Daftar judul="Perangkat" isi={data.perangkat} maks={3} />
          </div>
          <p className="admin__muted">
            Satu kunjungan = satu halaman dibuka. Pengunjung unik dihitung per perangkat (perkiraan). Asal dan perangkat dihitung sekali per sesi. Tidak memakai
            cookie dan tidak menyimpan data pribadi.
          </p>
        </>
      )}
    </section>
  );
}
