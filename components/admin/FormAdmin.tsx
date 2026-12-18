"use client";

import { useState } from "react";
import { BADKO_CABANG, GELAR, PENGINAPAN, PENGINAPAN_LAIN, STATUS_PESERTA, TITIK_BERANGKAT } from "@/lib/pulang-data";

type Kirim = (body: Record<string, unknown>) => Promise<Record<string, unknown>>;

function Modal({ judul, tutup, children }: { judul: string; tutup: () => void; children: React.ReactNode }) {
  return (
    <div className="pd-modal" role="dialog" aria-modal="true" aria-label={judul} onClick={(e) => e.target === e.currentTarget && tutup()}>
      <div className="pd-modal__box">
        <div className="pd-modal__h">
          <h2>{judul}</h2>
          <button onClick={tutup} aria-label="Tutup">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const semuaCabang = BADKO_CABANG.flatMap((b) => b.cabang).sort((a, b) => a.localeCompare(b));

export function FormAkunBaru({ kirim, tutup, selesai }: { kirim: Kirim; tutup: () => void; selesai: () => void }) {
  const [f, setF] = useState({ nama: "", wa: "", cabang: "", status: "", penginapan: "", penginapanLain: "", kamar: "", pin: "" });
  const [galat, setGalat] = useState("");
  const [hasil, setHasil] = useState<{ wa: string; pin: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((v) => ({ ...v, [k]: e.target.value }));

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    setBusy(true);
    try {
      const j = await kirim({ aksi: "buatAkun", ...f });
      setHasil({ wa: String(j.wa), pin: String(j.pin) });
      selesai();
    } catch (err) {
      setGalat((err as Error).message);
    }
    setBusy(false);
  }

  if (hasil)
    return (
      <Modal judul="Akun dibuat" tutup={tutup}>
        <div className="pd-form">
          <p>
            Akun <b>{f.nama}</b> sudah dibuat. Kirim info masuk ini lewat WA pribadi ke peserta:
          </p>
          <div className="pd-pin">
            <span>No WA</span>
            <b>0{hasil.wa.slice(2)}</b>
            <span>PIN</span>
            <b>{hasil.pin}</b>
          </div>
          <p className="pd-muted">Peserta masuk di amanahkohati.com/pulang dan bisa mengganti PIN sendiri.</p>
          <button className="pd-btn" onClick={tutup}>
            Selesai
          </button>
        </div>
      </Modal>
    );

  return (
    <Modal judul="Tambah peserta baru" tutup={tutup}>
      <form className="pd-form" onSubmit={simpan}>
        <label>
          Nama
          <input value={f.nama} onChange={set("nama")} required maxLength={80} />
        </label>
        <label>
          Nomor WhatsApp
          <input value={f.wa} onChange={set("wa")} required inputMode="tel" placeholder="08…" />
        </label>
        <label>
          Cabang
          <select value={f.cabang} onChange={set("cabang")} required>
            <option value="">Pilih cabang…</option>
            {semuaCabang.map((c) => (
              <option key={c} value={c}>
                {c.replace(/^Kohati (HMI )?Cabang /, "")}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status peserta
          <select value={f.status} onChange={set("status")} required>
            <option value="">Pilih…</option>
            {STATUS_PESERTA.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <div className="pd-form__2">
          <label>
            Penginapan
            <select value={f.penginapan} onChange={set("penginapan")} required>
              <option value="">Pilih…</option>
              {PENGINAPAN.map((s) => (
                <option key={s}>{s}</option>
              ))}
              <option value={PENGINAPAN_LAIN}>Lainnya</option>
            </select>
          </label>
          <label>
            Kamar
            <input value={f.kamar} onChange={set("kamar")} required maxLength={20} />
          </label>
        </div>
        {f.penginapan === PENGINAPAN_LAIN && (
          <label>
            Nama penginapan
            <input value={f.penginapanLain} onChange={set("penginapanLain")} required maxLength={60} />
          </label>
        )}
        <label>
          PIN (6 angka)
          <input value={f.pin} onChange={set("pin")} inputMode="numeric" maxLength={6} placeholder="Kosongkan untuk dibuat otomatis" />
        </label>
        {galat && <p className="pd-alert pd-alert--err">{galat}</p>}
        <button className="pd-btn" disabled={busy}>
          {busy ? "Menyimpan…" : "Buat akun"}
        </button>
      </form>
    </Modal>
  );
}

type TiketAwal = { dari?: string; tujuan?: string; tanggal?: string; namaKtp?: string; gelar?: string; tanggalLahir?: string; catatan?: string; nik?: string } | null;

export function FormTiketAdmin({ wa, nama, awal, kirim, tutup, selesai }: { wa: string; nama: string; awal: TiketAwal; kirim: Kirim; tutup: () => void; selesai: () => void }) {
  const [f, setF] = useState({
    dari: awal?.dari ?? "",
    tujuan: awal?.tujuan ?? "",
    tanggal: awal?.tanggal ?? "",
    namaKtp: awal?.namaKtp ?? nama,
    gelar: awal?.gelar ?? "Nn",
    tanggalLahir: awal?.tanggalLahir ?? "",
    nik: "",
    catatan: awal?.catatan ?? "",
  });
  const [galat, setGalat] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((v) => ({ ...v, [k]: e.target.value }));

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    setBusy(true);
    try {
      await kirim({ aksi: "isiTiket", was: [wa], tiket: f });
      selesai();
      tutup();
    } catch (err) {
      setGalat((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <Modal judul={`${awal ? "Ubah" : "Isi"} tiket: ${nama}`} tutup={tutup}>
      <form className="pd-form" onSubmit={simpan}>
        <label>
          Moda / berangkat dari
          <select value={f.dari} onChange={set("dari")} required>
            <option value="">Pilih…</option>
            {TITIK_BERANGKAT.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tujuan
          <input value={f.tujuan} onChange={set("tujuan")} placeholder="mis. CGK – Soekarno-Hatta / Palembang" maxLength={120} required={f.dari !== "lainnya"} />
        </label>
        <label>
          Tanggal diajukan
          <input type="date" value={f.tanggal} onChange={set("tanggal")} />
        </label>
        <div className="pd-form__2">
          <label>
            Sapaan
            <select value={f.gelar} onChange={set("gelar")}>
              {GELAR.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <label>
            Nama sesuai KTP
            <input value={f.namaKtp} onChange={set("namaKtp")} required maxLength={80} />
          </label>
        </div>
        <label>
          Tanggal lahir
          <input type="date" value={f.tanggalLahir} onChange={set("tanggalLahir")} min="1940-01-01" max="2015-12-31" />
        </label>
        <label>
          NIK
          <input value={f.nik} onChange={set("nik")} inputMode="numeric" maxLength={16} placeholder={awal?.nik ? `Tersimpan ${awal.nik} · kosongkan bila tidak diubah` : "16 digit, boleh dikosongkan"} />
        </label>
        <label>
          Catatan
          <textarea rows={2} value={f.catatan} onChange={set("catatan")} maxLength={300} />
        </label>
        {awal && <p className="pd-muted">Status tiket, tanggal & moda yang sudah ditetapkan admin tidak berubah.</p>}
        {galat && <p className="pd-alert pd-alert--err">{galat}</p>}
        <button className="pd-btn" disabled={busy}>
          {busy ? "Menyimpan…" : "Simpan tiket"}
        </button>
      </form>
    </Modal>
  );
}
