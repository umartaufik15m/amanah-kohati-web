"use client";

import { useEffect, useMemo, useState } from "react";
import { BADKO_CABANG, PENGINAPAN, PENGINAPAN_LAIN, STATUS_PESERTA, STATUS_TIKET, TITIK_BERANGKAT } from "@/lib/pulang-data";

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
  catatanAdmin?: string;
};
type Baris = { wa: string; nama: string; badko: string; cabang: string; status: string; penginapan: string; kamar: string; dibuat: string; tiket: Tiket | null };

const dariSingkat = (id: string) => ({ pesawat: "Radin Inten", kapal: "Bakauheni", bus: "Rajabasa", lainnya: "Lainnya" })[id] ?? id;
const tglPendek = (d: string) => (d ? new Date(d + "T00:00:00+07:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : "-");
const waTampil = (w: string) => "0" + w.slice(2);

async function post(body: unknown) {
  const r = await fetch("/api/admin/pulang", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Gagal.");
  return j;
}

const F_KOSONG = { q: "", dari: "", tujuan: "", tanggal: "", status: "", peserta: "", badko: "", cabang: "", penginapan: "", catatan: "" };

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
  const [ubah, setUbah] = useState({ status: "", maskapai: "", kodeBooking: "", jadwal: "", alasan: "", catatanAdmin: "" });
  const [pesan, setPesan] = useState("");
  const [info, setInfo] = useState({ aktif: true, judul: "", teks: "" });
  const [ci, setCi] = useState({ aktif: false, judul: "Check-in Pleno 4", lat: "-5.376448", lng: "105.277942", radius: "150", buka: "", tutup: "" });
  const [hadir, setHadir] = useState<Record<string, string>>({});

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
      setHadir(j.hadir ?? {});
      const c = j.cfgCi;
      const lokal = (iso: string) => (iso ? new Date(Date.parse(iso) + 7 * 3600_000).toISOString().slice(0, 16) : "");
      setCi({ aktif: c.aktif, judul: c.judul, lat: String(c.lat), lng: String(c.lng), radius: String(c.radius), buka: lokal(c.buka), tutup: lokal(c.tutup) });
      setSt("ok");
    } catch {
      setSt("gagal");
    }
  }
  useEffect(() => {
    muat();
  }, []);

  const penuh = useMemo(() => data.filter((r) => r.status === "Penuh"), [data]);

  const tampil = useMemo(() => {
    const q = f.q.toLowerCase();
    return data.filter((r) => {
      const t = r.tiket;
      if (q && !`${r.nama} ${r.wa} ${r.cabang} ${t?.namaKtp ?? ""} ${t?.tujuan ?? ""}`.toLowerCase().includes(q)) return false;
      if (f.peserta && r.status !== f.peserta) return false;
      if (f.badko && r.badko !== f.badko) return false;
      if (f.cabang && r.cabang !== f.cabang) return false;
      if (f.penginapan && (f.penginapan === PENGINAPAN_LAIN ? !r.penginapan.startsWith(PENGINAPAN_LAIN) : r.penginapan !== f.penginapan)) return false;
      if (f.catatan && !t?.catatan) return false;
      if (f.status === "__belum") return !t;
      if (f.status && t?.status !== f.status) return false;
      if (f.dari && t?.dari !== f.dari) return false;
      if (f.tujuan && !(t?.tujuan ?? "").toLowerCase().includes(f.tujuan.toLowerCase())) return false;
      if (f.tanggal && t?.tanggal !== f.tanggal) return false;
      return true;
    });
  }, [data, f]);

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
      tanggal: hitung((r) => r.tiket?.tanggal, data).sort((a, b) => a[0].localeCompare(b[0])),
      badko: hitung((r) => r.badko, data).sort((a, b) => a[0].localeCompare(b[0])),
      cabang: hitung((r) => r.cabang, f.badko ? data.filter((r) => r.badko === f.badko) : data).sort((a, b) => a[0].localeCompare(b[0])),
    };
  }, [data, f.badko]);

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
    setUbah({ status: "", maskapai: "", kodeBooking: "", jadwal: "", alasan: "", catatanAdmin: "" });
    muat();
  }

  async function ekspor() {
    const was = target();
    if (!was.length) return;
    if (!confirm(`Unduh ${was.length} data LENGKAP dengan NIK?\nKirim hanya ke kontak resmi maskapai, jangan ke grup WA.`)) return;
    const j = await post({ aksi: "ekspor", was });
    const rows: (string | number)[][] = [["No", "Sapaan", "Nama sesuai KTP", "NIK", "No WA", "Berangkat dari", "Tujuan", "Tanggal", "Cabang", "Badko", "Status peserta", "Penginapan", "Kamar", "Status tiket", "Maskapai/armada", "Kode booking", "Jadwal", "Catatan peserta"]];
    (j.data as Baris[]).forEach((r, i) => {
      const t = r.tiket;
      rows.push([i + 1, t?.gelar ?? "", t?.namaKtp ?? r.nama, teks(t?.nik ?? ""), teks(waTampil(r.wa)), t ? dariSingkat(t.dari) : "", t?.tujuan ?? "", t?.tanggal ?? "", r.cabang, r.badko, r.status, r.penginapan, r.kamar, t?.status ?? "Belum isi", t?.maskapai ?? "", t?.kodeBooking ?? "", t?.jadwal ?? "", t?.catatan ?? ""]);
    });
    unduh(`manifest-kepulangan-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    muat();
  }

  function eksporTanpaNik() {
    const pilihSet = new Set(target());
    const rows: (string | number)[][] = [["No", "Nama", "No WA", "Cabang", "Badko", "Status peserta", "Penginapan", "Kamar", "Berangkat dari", "Tujuan", "Tanggal", "Status tiket"]];
    data
      .filter((r) => pilihSet.has(r.wa))
      .forEach((r, i) => rows.push([i + 1, r.nama, teks(waTampil(r.wa)), r.cabang, r.badko, r.status, r.penginapan, r.kamar, r.tiket ? dariSingkat(r.tiket.dari) : "", r.tiket?.tujuan ?? "", r.tiket?.tanggal ?? "", r.tiket?.status ?? "Belum isi"]));
    unduh(`rekap-kepulangan-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  }

  function eksporCheckin() {
    const jam = (v: string) => new Date(v.split("|")[0]).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
    const urut = [...penuh].sort((a, b) => a.badko.localeCompare(b.badko) || a.cabang.localeCompare(b.cabang));
    const n = urut.filter((r) => hadir[r.wa]).length;
    const rows: (string | number)[][] = [
      ["Laporan Check-in Pleno 4, peserta Penuh"],
      [`Diunduh ${jam(new Date().toISOString())} WIB`, `Hadir ${n} dari ${urut.length}`],
      [],
      ["No", "Nama", "No WA", "Cabang", "Badko", "Penginapan", "Kamar", "Kehadiran", "Jam check-in (WIB)", "Cara"],
    ];
    urut.forEach((r, i) => {
      const h = hadir[r.wa];
      rows.push([i + 1, r.nama, teks(waTampil(r.wa)), r.cabang, r.badko, r.penginapan, r.kamar, h ? "Hadir" : "Belum", h ? jam(h) : "", h ? (h.includes("|manual") ? "Manual admin" : "GPS") : ""]);
    });
    unduh(`laporan-checkin-pleno4-${new Date().toISOString().slice(0, 10)}.csv`, rows);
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

  async function simpanCi() {
    const wib = (v: string) => (v ? `${v}:00+07:00` : "");
    await post({ aksi: "cfgCheckin", ...ci, buka: wib(ci.buka), tutup: wib(ci.tutup) });
    setPesan("Pengaturan check-in disimpan.");
    muat();
  }
  async function tandai(wa: string, hadirBaru: boolean) {
    await post({ aksi: "tandaiHadir", was: [wa], hadir: hadirBaru });
    muat();
  }
  async function hapusCi() {
    if (!confirm("Hapus semua data check-in? Tidak bisa dibatalkan. Lakukan setelah pleno selesai.")) return;
    await post({ aksi: "hapusCheckin" });
    muat();
  }

  async function hapusNik() {
    if (!confirm("Hapus SEMUA NIK dari sistem? Tindakan ini tidak bisa dibatalkan. Lakukan setelah semua tiket terbit/perjalanan selesai.")) return;
    const j = await post({ aksi: "hapusNik" });
    setPesan(`NIK dihapus dari ${j.n} tiket.`);
    muat();
  }

  async function hapusPilih() {
    if (!pilih.size || !confirm(`Hapus ${pilih.size} akun beserta tiketnya? Tidak bisa dibatalkan.`)) return;
    await post({ aksi: "hapus", was: [...pilih] });
    setPilih(new Set());
    muat();
  }

  return (
    <section className="admin__card" id="kepulangan">
      <div className="admin__head">
        <h2>Tiket Kepulangan Peserta</h2>
        <div className="admin__item-actions">
          <a href="/pulang" target="_blank">
            Buka halaman ↗
          </a>
          <button onClick={muat} disabled={st === "muat"}>
            {st === "muat" ? "Memuat…" : "Muat ulang"}
          </button>
        </div>
      </div>

      {st === "mati" && <p className="admin__warn">Penyimpanan belum aktif. Hubungkan Upstash for Redis di Vercel (Storage), lalu Redeploy.</p>}
      {st === "gagal" && <p className="admin__err">Gagal memuat data.</p>}

      {st === "ok" && (
        <>
          {!terbuka && <p className="admin__warn">Halaman /pulang masih tersembunyi untuk umum. Untuk membukanya, tambahkan Environment Variable <b>PULANG_AKTIF = 1</b> di Vercel lalu Redeploy. Admin yang sedang login tetap bisa mencoba halamannya.</p>}
          <div className="stat-tiles">
            <div>
              <span>Akun</span>
              <b>{angka.akun}</b>
              <small>{angka.akun - angka.tiket} belum isi tiket</small>
            </div>
            <div>
              <span>Isi tiket</span>
              <b>{angka.tiket}</b>
              <small>{angka["Terdaftar"] ?? 0} menunggu verifikasi</small>
            </div>
            <div>
              <span>Diproses</span>
              <b>{(angka["Terverifikasi"] ?? 0) + (angka["Diproses"] ?? 0)}</b>
              <small>terverifikasi + diproses</small>
            </div>
            <div>
              <span>Tiket terbit</span>
              <b>{(angka["Tiket Terbit"] ?? 0) + (angka["Berangkat"] ?? 0)}</b>
              <small>{angka["Berangkat"] ?? 0} sudah berangkat</small>
            </div>
          </div>

          <p style={{ marginBottom: 12 }}>
            Pendaftaran akun: <b>{buka ? "DIBUKA" : "DITUTUP"}</b>{" "}
            <button
              onClick={async () => {
                await post({ aksi: "buka", buka: !buka });
                muat();
              }}
            >
              {buka ? "Tutup pendaftaran" : "Buka pendaftaran"}
            </button>
          </p>

          <details style={{ marginBottom: 14 }}>
            <summary>
              <b>Check-in Pleno 4 (peserta Penuh)</b> · {ci.aktif ? "aktif" : "mati"} · {penuh.filter((r) => hadir[r.wa]).length}/{penuh.length} hadir
            </summary>
            <div className="plad-info">
              <label>
                <input type="checkbox" checked={ci.aktif} onChange={(e) => setCi((v) => ({ ...v, aktif: e.target.checked }))} /> Aktifkan menu check-in di akun peserta Penuh
              </label>
              <div className="plad-bulk">
                <label>
                  Lintang
                  <input value={ci.lat} onChange={(e) => setCi((v) => ({ ...v, lat: e.target.value }))} />
                </label>
                <label>
                  Bujur
                  <input value={ci.lng} onChange={(e) => setCi((v) => ({ ...v, lng: e.target.value }))} />
                </label>
                <label>
                  Radius (meter)
                  <input inputMode="numeric" value={ci.radius} onChange={(e) => setCi((v) => ({ ...v, radius: e.target.value }))} />
                </label>
                <label>
                  Dibuka (WIB)
                  <input type="datetime-local" value={ci.buka} onChange={(e) => setCi((v) => ({ ...v, buka: e.target.value }))} />
                </label>
                <label>
                  Ditutup (WIB)
                  <input type="datetime-local" value={ci.tutup} onChange={(e) => setCi((v) => ({ ...v, tutup: e.target.value }))} />
                </label>
              </div>
              <div className="plad-tools">
                <button className="btn btn--small" onClick={simpanCi}>
                  Simpan pengaturan
                </button>
                <button onClick={eksporCheckin}>Unduh laporan check-in (CSV)</button>
                <button onClick={hapusCi}>Hapus semua data check-in</button>
              </div>
              <small className="admin__muted">Koordinat peserta tidak disimpan, hanya jam check-in. Yang gagal karena GPS bisa ditandai hadir manual.</small>
              <b>Belum check-in ({penuh.filter((r) => !hadir[r.wa]).length})</b>
              <ul className="plad-ci">
                {penuh
                  .filter((r) => !hadir[r.wa])
                  .map((r) => (
                    <li key={r.wa}>
                      <span>
                        {r.nama} · {r.cabang}
                      </span>
                      <a href={`https://wa.me/${r.wa}`} target="_blank" rel="noopener noreferrer">
                        WA
                      </a>
                      <button onClick={() => tandai(r.wa, true)}>Tandai hadir</button>
                    </li>
                  ))}
              </ul>
              <b>Sudah check-in ({penuh.filter((r) => hadir[r.wa]).length})</b>
              <ul className="plad-ci">
                {penuh
                  .filter((r) => hadir[r.wa])
                  .map((r) => (
                    <li key={r.wa}>
                      <span>
                        {r.nama} · {r.cabang}
                      </span>
                      <small>
                        {new Date(hadir[r.wa].split("|")[0]).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })}
                        {hadir[r.wa].includes("|manual") ? " (manual)" : ""}
                      </small>
                      <button onClick={() => tandai(r.wa, false)}>Batalkan</button>
                    </li>
                  ))}
              </ul>
            </div>
          </details>

          <details style={{ marginBottom: 14 }}>
            <summary>
              <b>Pengumuman di akun peserta</b> · {info.aktif ? "tampil" : "dimatikan"}
            </summary>
            <div className="plad-info">
              <label>
                <input type="checkbox" checked={info.aktif} onChange={(e) => setInfo((v) => ({ ...v, aktif: e.target.checked }))} /> Tampilkan di akun peserta
              </label>
              <input value={info.judul} onChange={(e) => setInfo((v) => ({ ...v, judul: e.target.value }))} placeholder="Judul" maxLength={80} />
              <textarea rows={9} value={info.teks} onChange={(e) => setInfo((v) => ({ ...v, teks: e.target.value }))} placeholder="Isi pengumuman. Pisahkan paragraf dengan baris kosong. **teks** untuk tebal." />
              <button className="btn btn--small" onClick={simpanInfo}>
                Simpan pengumuman
              </button>
            </div>
          </details>

          <div className="plad-filter">
            <label>
              Tanggal pulang
              <select value={f.tanggal} onChange={set("tanggal")}>
                <option value="">Semua tanggal</option>
                {opsi.tanggal.map(([k, n]) => (
                  <option key={k} value={k}>
                    {tglPendek(k)} ({n})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Badko
              <select value={f.badko} onChange={(e) => setF((v) => ({ ...v, badko: e.target.value, cabang: "" }))}>
                <option value="">Semua badko</option>
                {opsi.badko.map(([k, n]) => (
                  <option key={k} value={k}>
                    {k.replace(/^Kohati Badko /, "")} ({n})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Cabang
              <select value={f.cabang} onChange={set("cabang")}>
                <option value="">Semua cabang</option>
                {opsi.cabang.map(([k, n]) => (
                  <option key={k} value={k}>
                    {k.replace(/^Kohati (HMI )?Cabang /, "")} ({n})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Cari
              <input placeholder="Nama / WA / tujuan" value={f.q} onChange={set("q")} />
            </label>
          </div>
          <details className="plad-lain">
            <summary>Filter lainnya</summary>
            <div className="plad-tools">
              <select value={f.status} onChange={set("status")}>
                <option value="">Semua status tiket</option>
                <option value="__belum">Belum isi tiket</option>
                {STATUS_TIKET.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <select value={f.dari} onChange={set("dari")}>
                <option value="">Semua titik berangkat</option>
                {TITIK_BERANGKAT.map((t) => (
                  <option key={t.id} value={t.id}>
                    {dariSingkat(t.id)}
                  </option>
                ))}
              </select>
              <input placeholder="Tujuan (mis. CGK / Makassar)" value={f.tujuan} onChange={set("tujuan")} />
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
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14 }}>
                <input type="checkbox" checked={!!f.catatan} onChange={(e) => setF((v) => ({ ...v, catatan: e.target.checked ? "1" : "" }))} /> Ada catatan
              </label>
            </div>
          </details>
          {Object.values(f).some(Boolean) && (
            <p className="plad-aktif">
              Filter aktif · <button onClick={() => setF(F_KOSONG)}>Reset semua filter</button>
            </p>
          )}

          <div className="plad-tools">
            <span className="admin__muted">
              {tampil.length} ditampilkan · {pilih.size} dipilih
            </span>
            <button onClick={ekspor}>Unduh manifest + NIK ({pilih.size || tampil.length})</button>
            <button onClick={eksporTanpaNik}>Unduh rekap tanpa NIK</button>
            {pilih.size > 0 && <button onClick={() => setPilih(new Set())}>Batal pilih</button>}
            {pilih.size > 0 && <button onClick={hapusPilih}>Hapus akun terpilih</button>}
          </div>

          {pilih.size > 0 && (
            <div className="plad-bulk">
              <select value={ubah.status} onChange={(e) => setUbah((v) => ({ ...v, status: e.target.value }))}>
                <option value="">Ubah status…</option>
                {STATUS_TIKET.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <input placeholder="Maskapai / armada" value={ubah.maskapai} onChange={(e) => setUbah((v) => ({ ...v, maskapai: e.target.value }))} />
              <input placeholder="Kode booking" value={ubah.kodeBooking} onChange={(e) => setUbah((v) => ({ ...v, kodeBooking: e.target.value }))} />
              <input placeholder="Jadwal (mis. 14 Des · 09.40 · GA 123)" value={ubah.jadwal} onChange={(e) => setUbah((v) => ({ ...v, jadwal: e.target.value }))} />
              <input placeholder="Alasan (jika ditolak/batal)" value={ubah.alasan} onChange={(e) => setUbah((v) => ({ ...v, alasan: e.target.value }))} />
              <input placeholder="Info untuk peserta (titik kumpul, dll.)" value={ubah.catatanAdmin} onChange={(e) => setUbah((v) => ({ ...v, catatanAdmin: e.target.value }))} />
              <button className="btn btn--small" onClick={terapkan}>
                Terapkan ke {pilih.size} peserta
              </button>
            </div>
          )}
          {pesan && <p className="admin__status">{pesan}</p>}

          <div className="plad-wrap">
            <table className="plad-table">
              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      checked={semuaTerpilih}
                      onChange={() => setPilih(semuaTerpilih ? new Set() : new Set(tampil.map((r) => r.wa)))}
                      aria-label="Pilih semua yang ditampilkan"
                    />
                  </th>
                  <th>Peserta</th>
                  <th>Cabang</th>
                  <th>Inap</th>
                  <th>Rute</th>
                  <th>NIK</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {tampil.map((r) => (
                  <tr key={r.wa}>
                    <td>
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
                      <b>{r.tiket ? `${r.tiket.gelar} ${r.tiket.namaKtp}` : r.nama}</b>
                      <br />
                      <a href={`https://wa.me/${r.wa}`} target="_blank" rel="noopener noreferrer">
                        {waTampil(r.wa)}
                      </a>{" "}
                      · {r.status}
                    </td>
                    <td>{r.cabang}</td>
                    <td>
                      {r.penginapan}
                      <br />
                      Kamar {r.kamar}
                    </td>
                    <td>
                      {r.tiket ? (
                        <>
                          {dariSingkat(r.tiket.dari)} → {r.tiket.tujuan || "-"}
                          <br />
                          {tglPendek(r.tiket.tanggal)}
                          {r.tiket.catatan && (
                            <div className="plad-catatan">
                              <small>Catatan peserta</small>
                              {r.tiket.catatan}
                            </div>
                          )}
                        </>
                      ) : (
                        <span className="admin__muted">belum isi</span>
                      )}
                    </td>
                    <td>{r.tiket?.nik || "-"}</td>
                    <td>
                      <span className="plad-badge" data-s={r.tiket?.status ?? ""}>
                        {r.tiket?.status ?? "—"}
                      </span>
                      {r.tiket?.kodeBooking && (
                        <>
                          <br />
                          {r.tiket.kodeBooking}
                        </>
                      )}
                    </td>
                    <td>
                      <button onClick={() => ubahKamar(r)}>Edit</button> <button onClick={() => resetPin(r)}>Reset PIN</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <details style={{ marginTop: 16 }}>
            <summary>Keamanan data & log</summary>
            <p className="admin__muted">Setiap unduhan manifest dengan NIK dan perubahan status tercatat di bawah. Setelah semua peserta berangkat, hapus NIK dari sistem.</p>
            <button onClick={hapusNik} style={{ margin: "10px 0" }}>
              Hapus semua NIK
            </button>
            <ul className="admin__muted" style={{ fontSize: 12, display: "grid", gap: 4 }}>
              {log.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          </details>
        </>
      )}
    </section>
  );
}
