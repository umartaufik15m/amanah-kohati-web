"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Cari, { type Opsi } from "./Cari";
import { BADKO_CABANG, BANDARA, GELAR, KONTAK_TIKET, KONTAK_UMAR, PENGINAPAN, PENGINAPAN_LAIN, STATUS_PESERTA, TITIK_BERANGKAT, labelStatus } from "@/lib/pulang-data";

type Akun = { wa: string; nama: string; badko: string; cabang: string; status: string; penginapan: string; kamar: string };
type Tiket = {
  dari: string;
  tujuan: string;
  tanggal: string;
  namaKtp: string;
  tanggalLahir?: string;
  gelar: string;
  nik: string;
  catatan: string;
  status: string;
  alasan?: string;
  maskapai?: string;
  kodeBooking?: string;
  jadwal?: string;
  tanggalTetap?: string;
  jam?: string;
  nomorPerjalanan?: string;
  modaTetap?: string;
  tujuanTetap?: string;
  catatanAdmin?: string;
  bisaUbah: boolean;
};

const ALUR = ["Terdaftar", "Terverifikasi", "Diproses", "Tiket Terbit", "Berangkat"];
const waUmar = (pesan: string) => `https://wa.me/${KONTAK_UMAR.wa}?text=${encodeURIComponent(pesan)}`;
const waTiket = (pesan: string) => `https://wa.me/${KONTAK_TIKET.wa}?text=${encodeURIComponent(pesan)}`;
const tgl = (d: string) => (d ? new Date(d + "T00:00:00+07:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "-");
const labelDari = (id: string) => TITIK_BERANGKAT.find((t) => t.id === id)?.label ?? id;
const MODA: Record<string, [string, string]> = {
  pesawat: ["Pesawat", "Bandara Radin Inten II"],
  kapal: ["Kapal", "Pelabuhan Bakauheni"],
  bus: ["Bus", "Terminal Rajabasa"],
  travel: ["Travel", "Dijemput di penginapan"],
  lainnya: ["Lainnya", "Dikoordinasikan dengan panitia"],
};

async function kirim(url: string, body?: unknown) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Terjadi kesalahan. Coba lagi.");
  return j;
}

function TombolTiket({ teks = "Hubungi Kak Mahdalena", pesan = "Halo Kak Mahdalena, saya peserta Munas KOHATI ingin bertanya soal tiket kepulangan." }) {
  return (
    <a className="btn btn--ghost-pink btn--small" href={waTiket(pesan)} target="_blank" rel="noopener noreferrer">
      {teks}
    </a>
  );
}

function TombolUmar({ teks = "Hubungi Umar", pesan = "Halo Kak Umar, saya peserta Munas KOHATI ingin bertanya soal tiket kepulangan." }) {
  return (
    <a className="btn btn--ghost-pink btn--small" href={waUmar(pesan)} target="_blank" rel="noopener noreferrer">
      {teks}
    </a>
  );
}

// ---------------- Masuk / Daftar ----------------
function Gerbang({ selesai }: { selesai: () => void }) {
  const [mode, setMode] = useState<"masuk" | "daftar">("masuk");
  const [f, setF] = useState({ wa: "", pin: "", pin2: "", nama: "", cabang: "", status: "", penginapan: "", penginapanLain: "", kamar: "", website: "" });
  const [galat, setGalat] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((v) => ({ ...v, [k]: e.target.value }));
  const opsiCabang: Opsi[] = useMemo(() => BADKO_CABANG.flatMap((b) => b.cabang.map((c) => ({ nilai: c, label: c, grup: b.badko }))), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    if (mode === "daftar" && f.pin !== f.pin2) return setGalat("Konfirmasi PIN tidak sama.");
    setBusy(true);
    try {
      await kirim(mode === "masuk" ? "/api/pulang/masuk" : "/api/pulang/daftar", f);
      selesai();
    } catch (err) {
      setGalat((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pl-card">
      <div className="pl-tabs" role="tablist">
        <button role="tab" aria-selected={mode === "masuk"} className={mode === "masuk" ? "is-on" : ""} onClick={() => setMode("masuk")}>
          Masuk
        </button>
        <button role="tab" aria-selected={mode === "daftar"} className={mode === "daftar" ? "is-on" : ""} onClick={() => setMode("daftar")}>
          Buat Akun
        </button>
      </div>
      <form className="aspirasi__form" onSubmit={submit}>
        <label>
          Nomor WhatsApp
          <input inputMode="tel" placeholder="08xxxxxxxxxx" value={f.wa} onChange={set("wa")} required />
        </label>
        {mode === "daftar" && (
          <>
            <label>
              Nama lengkap
              <input value={f.nama} onChange={set("nama")} required maxLength={80} />
            </label>
            <label>
              Asal cabang
              <Cari opsi={opsiCabang} value={f.cabang} onChange={(v) => setF((x) => ({ ...x, cabang: v }))} placeholder="Ketik nama cabang atau badko…" />
            </label>
            <div className="aspirasi__row">
              <label>
                Status peserta
                <select value={f.status} onChange={set("status")} required>
                  <option value="">Pilih…</option>
                  {STATUS_PESERTA.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Penginapan
                <select value={f.penginapan} onChange={set("penginapan")} required>
                  <option value="">Pilih…</option>
                  {PENGINAPAN.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                  <option value={PENGINAPAN_LAIN}>Lainnya (tulis sendiri)</option>
                </select>
              </label>
            </div>
            <p className="pl-note">Setiap cabang hanya bisa mendaftarkan satu Penuh dan satu Peninjau. Kalau kuotanya sudah terisi, silakan koordinasi dengan cabangmu.</p>
            {f.penginapan === PENGINAPAN_LAIN && (
              <label>
                Nama penginapan
                <input value={f.penginapanLain} onChange={set("penginapanLain")} required maxLength={60} placeholder="Contoh: Hotel Bukit Randu" />
              </label>
            )}
            <label>
              Nomor kamar
              <input value={f.kamar} onChange={set("kamar")} required maxLength={20} />
            </label>
          </>
        )}
        <div className={mode === "daftar" ? "aspirasi__row" : ""}>
          <label>
            {mode === "daftar" ? "Buat PIN (6 angka)" : "PIN (6 angka)"}
            <input type="password" inputMode="numeric" pattern="\d{6}" maxLength={6} value={f.pin} onChange={set("pin")} required />
          </label>
          {mode === "daftar" && (
            <label>
              Ulangi PIN
              <input type="password" inputMode="numeric" pattern="\d{6}" maxLength={6} value={f.pin2} onChange={set("pin2")} required />
            </label>
          )}
        </div>
        <input className="aspirasi__hp" tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} aria-hidden="true" />
        {mode === "daftar" && <p className="pl-note">Ingat PIN-mu. PIN dipakai setiap kali masuk untuk mengecek status tiket.</p>}
        {galat && <p className="aspirasi__err">{galat}</p>}
        <div className="aspirasi__submit">
          <button className="btn" disabled={busy}>
            {busy ? "Memproses…" : mode === "masuk" ? "Masuk" : "Buat Akun"}
          </button>
          {mode === "masuk" && <TombolUmar teks="Lupa PIN?" pesan="Halo Kak Umar, saya lupa PIN akun kepulangan Munas KOHATI. Nomor WA saya: " />}
        </div>
      </form>
    </div>
  );
}

// ---------------- Form tiket ----------------
function FormTiket({ awal, akun, selesai, batal }: { awal: Tiket | null; akun: Akun; selesai: (t: Tiket) => void; batal?: () => void }) {
  const [f, setF] = useState({
    dari: awal?.dari ?? "",
    tujuan: awal?.tujuan ?? "",
    tanggal: awal?.tanggal ?? "",
    namaKtp: awal?.namaKtp ?? akun.nama,
    gelar: awal?.gelar ?? "Nn",
    tanggalLahir: awal?.tanggalLahir ?? "",
    nik: "",
    catatan: awal?.catatan ?? "",
    setuju: false,
  });
  const [galat, setGalat] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((v) => ({ ...v, [k]: e.target.value }));
  const opsiBandara: Opsi[] = useMemo(() => BANDARA.map((b) => ({ nilai: `${b.kode} — ${b.nama}, ${b.kota}`, label: `${b.kota} · ${b.nama} (${b.kode})`, kata: b.kode })), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    setBusy(true);
    try {
      const j = await kirim("/api/pulang/tiket", f);
      selesai(j.tiket);
    } catch (err) {
      setGalat((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="pl-card aspirasi__form" onSubmit={submit}>
      <h2 className="pl-h2">Data Tiket Kepulangan</h2>
      <label>
        Berangkat dari
        <select value={f.dari} onChange={(e) => setF((v) => ({ ...v, dari: e.target.value, tujuan: "" }))} required>
          <option value="">Pilih titik keberangkatan…</option>
          {TITIK_BERANGKAT.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </label>

      {f.dari === "lainnya" && (
        <div className="pl-info">
          Untuk pilihan lain, tuliskan rencana kepulanganmu di catatan, lalu konfirmasi langsung ke Kak Mahdalena (PIC tiket kepulangan).
          <div style={{ marginTop: 10 }}>
            <TombolTiket pesan={`Halo Kak Mahdalena, saya ${akun.nama} (${akun.cabang}) ingin konfirmasi kepulangan dengan moda lain.`} />
          </div>
        </div>
      )}

      {f.dari === "pesawat" && (
        <label>
          Bandara tujuan
          <Cari opsi={opsiBandara} value={f.tujuan} onChange={(v) => setF((x) => ({ ...x, tujuan: v }))} placeholder="Ketik kota atau nama bandara, mis. Makassar" />
        </label>
      )}
      {(f.dari === "kapal" || f.dari === "bus" || f.dari === "travel") && (
        <label>
          Kota tujuan
          <input value={f.tujuan} onChange={set("tujuan")} placeholder={f.dari === "kapal" ? "mis. Merak, lalu lanjut ke Bandung" : f.dari === "travel" ? "mis. Palembang (sebutkan kota/alamat tujuan)" : "mis. Palembang"} required maxLength={120} />
        </label>
      )}

      {f.dari && f.dari !== "lainnya" && (
        <label>
          Tanggal pulang
          <input type="date" value={f.tanggal} onChange={set("tanggal")} required />
        </label>
      )}

      <div className="aspirasi__row">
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
        <input type="date" value={f.tanggalLahir} onChange={set("tanggalLahir")} min="1940-01-01" max="2015-12-31" required />
      </label>
      <label>
        NIK (16 digit)
        <input inputMode="numeric" pattern="\d{16}" maxLength={16} value={f.nik} onChange={set("nik")} placeholder={awal?.nik ? `Tersimpan: ${awal.nik} — isi ulang untuk menyimpan perubahan` : ""} required />
      </label>
      <label>
        Catatan (opsional)
        <textarea rows={3} value={f.catatan} onChange={set("catatan")} maxLength={300} placeholder="Kebutuhan khusus, rencana lanjutan, dll." />
      </label>
      <label className="pl-cek">
        <input type="checkbox" checked={f.setuju} onChange={(e) => setF((v) => ({ ...v, setuju: e.target.checked }))} />
        <span>Saya setuju nama dan NIK saya digunakan hanya untuk pemesanan tiket kepulangan. NIK akan dihapus setelah perjalanan selesai.</span>
      </label>
      {galat && <p className="aspirasi__err">{galat}</p>}
      <div className="aspirasi__submit">
        <button className="btn" disabled={busy}>
          {busy ? "Menyimpan…" : "Kirim Data Tiket"}
        </button>
        {batal && (
          <button type="button" className="btn btn--ghost-pink" onClick={batal}>
            Batal
          </button>
        )}
      </div>
    </form>
  );
}

// ---------------- Dashboard ----------------
const LABEL_ALUR = ["Terdaftar", "Terverifikasi", "Diproses", "Tiket terbit", "Dipulangkan"];
const rapiTujuan = (x: string) => x.replace(/\s+—\s+/g, " ").replace(/\s*\/\s*/g, "/");

function Baris({ l, children, kode }: { l: string; children: React.ReactNode; kode?: boolean }) {
  return (
    <div className="pl2-baris">
      <dt>{l}</dt>
      <dd className={kode ? "pl-kode" : ""}>{children}</dd>
    </div>
  );
}

function Status({ t, ubah }: { t: Tiket; ubah?: () => void }) {
  const idx = ALUR.indexOf(t.status);
  const gagal = t.status === "Ditolak" || t.status === "Batal";
  const adaJadwal = !!(t.modaTetap || t.tujuanTetap || t.tanggalTetap || t.jam || t.maskapai || t.kodeBooking || t.nomorPerjalanan || t.jadwal);
  const modaBeda = !!t.modaTetap && t.modaTetap !== t.dari;
  const tujuanBeda = !!t.tujuanTetap && t.tujuanTetap !== t.tujuan;
  return (
    <div className="pl2-kartu">
      {gagal ? (
        <div className="pl2-gagal">
          <b>Tiket {t.status.toLowerCase()}</b>
          {t.alasan && <p>{t.alasan}</p>}
        </div>
      ) : (
        <ol className="pl2-langkah" aria-label="Status tiket">
          {ALUR.map((s, i) => (
            <li key={s} className={i < idx ? "is-lewat" : i === idx ? "is-kini" : ""} aria-current={i === idx ? "step" : undefined}>
              <i />
              <span>{LABEL_ALUR[i]}</span>
            </li>
          ))}
        </ol>
      )}

      {adaJadwal ? (
        <div className="pl2-jadwal">
          <b>Jadwal dari panitia</b>
          <dl>
            {(modaBeda || tujuanBeda) && (
              <>
                <Baris l="Moda">
                  {MODA[t.modaTetap || t.dari]?.[0] ?? labelDari(t.modaTetap || t.dari)}
                  {modaBeda && <em className="pl2-ganti">Berubah</em>}
                </Baris>
                <Baris l="Berangkat dari">{MODA[t.modaTetap || t.dari]?.[1] ?? labelDari(t.modaTetap || t.dari)}</Baris>
                <Baris l="Tujuan">
                  {rapiTujuan(t.tujuanTetap || t.tujuan || "—")}
                  {tujuanBeda && <em className="pl2-ganti">Berubah</em>}
                </Baris>
              </>
            )}
            <Baris l="Tanggal pulang">{t.tanggalTetap ? tgl(t.tanggalTetap) : "Belum ditetapkan"}</Baris>
            {t.jam && <Baris l="Jam berangkat">{t.jam.replace(":", ".")} WIB</Baris>}
            {t.maskapai && <Baris l="Maskapai / armada">{t.maskapai}</Baris>}
            {t.nomorPerjalanan && <Baris l="No. perjalanan">{t.nomorPerjalanan}</Baris>}
            {t.kodeBooking && (
              <Baris l="Kode booking" kode>
                {t.kodeBooking}
              </Baris>
            )}
            {t.jadwal && <Baris l="Keterangan">{t.jadwal}</Baris>}
          </dl>
        </div>
      ) : (
        !gagal && <p className="pl2-belum">Jadwal pulang belum ditetapkan. Tanggal dan jam akan muncul di sini setelah panitia memprosesnya.</p>
      )}

      {t.catatanAdmin && (
        <p className="pl2-infopanitia">
          <b>Info dari panitia</b>
          {t.catatanAdmin}
        </p>
      )}

      <dl className="pl2-dl">
        <Baris l="Moda">{MODA[t.dari]?.[0] ?? labelDari(t.dari)}</Baris>
        <Baris l="Berangkat dari">{MODA[t.dari]?.[1] ?? labelDari(t.dari)}</Baris>
        <Baris l="Tujuan">{rapiTujuan(t.tujuan || "—")}</Baris>
        <Baris l="Tanggal diajukan">{tgl(t.tanggal)}</Baris>
        <Baris l="Penumpang">
          {t.gelar} {t.namaKtp}
        </Baris>
        {t.tanggalLahir && <Baris l="Tanggal lahir">{new Date(t.tanggalLahir + "T00:00:00+07:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</Baris>}
        <Baris l="NIK">{t.nik || "—"}</Baris>
      </dl>

      {ubah && (
        <button className="pl2-ubah" onClick={ubah}>
          Ubah data tiket
        </button>
      )}
    </div>
  );
}

function Pengumuman({ info }: { info: { judul: string; teks: string } }) {
  const baris = (t: string) =>
    t.split(/(\*\*[^*]+\*\*)/).map((x, i) => (x.startsWith("**") && x.endsWith("**") ? <b key={i}>{x.slice(2, -2)}</b> : x));
  return (
    <aside className="pl2-umum" role="note">
      <b className="pl2-umum__judul">
        <Ikon d="M3 10v4h3l6 4V6L6 10zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" />
        {info.judul}
      </b>
      {info.teks.split(/\n{2,}/).map((p, i) => (
        <p key={i}>{baris(p)}</p>
      ))}
    </aside>
  );
}

// ---------------- Ubah profil & PIN ----------------
function FormProfil({ akun, selesai, batal }: { akun: Akun; selesai: () => void; batal: () => void }) {
  const lain = akun.penginapan.startsWith(`${PENGINAPAN_LAIN}: `);
  const [f, setF] = useState({
    wa: "0" + akun.wa.slice(2),
    nama: akun.nama,
    cabang: akun.cabang,
    status: akun.status,
    penginapan: lain ? PENGINAPAN_LAIN : akun.penginapan,
    penginapanLain: lain ? akun.penginapan.slice(PENGINAPAN_LAIN.length + 2) : "",
    kamar: akun.kamar,
    pinSaatIni: "",
  });
  const [galat, setGalat] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((v) => ({ ...v, [k]: e.target.value }));
  const waBerubah = f.wa.replace(/\D/g, "").replace(/^0/, "62") !== akun.wa;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    setBusy(true);
    try {
      await kirim("/api/pulang/profil", f);
      selesai();
    } catch (err) {
      setGalat((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pl-card">
      <h2 className="pl-h2">Ubah Profil</h2>
      <form className="aspirasi__form" onSubmit={submit}>
        <label>
          Nama lengkap
          <input value={f.nama} onChange={set("nama")} required maxLength={80} />
        </label>
        <label>
          Nomor WhatsApp
          <input inputMode="tel" value={f.wa} onChange={set("wa")} required />
        </label>
        {waBerubah && (
          <label>
            PIN saat ini (untuk mengganti nomor)
            <input type="password" inputMode="numeric" pattern="\d{6}" maxLength={6} value={f.pinSaatIni} onChange={set("pinSaatIni")} required />
          </label>
        )}
        <label>
          Asal cabang
          <input value={f.cabang} readOnly disabled />
          <small className="pl-note">Cabang hanya bisa diganti oleh admin. Hubungi Umar kalau ada yang keliru.</small>
        </label>
        <div className="aspirasi__row">
          <label>
            Status peserta
            <select value={f.status} onChange={set("status")} required>
              {STATUS_PESERTA.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Penginapan
            <select value={f.penginapan} onChange={set("penginapan")} required>
              {PENGINAPAN.map((s) => (
                <option key={s}>{s}</option>
              ))}
              <option value={PENGINAPAN_LAIN}>Lainnya (tulis sendiri)</option>
            </select>
          </label>
        </div>
        {f.penginapan === PENGINAPAN_LAIN && (
          <label>
            Nama penginapan
            <input value={f.penginapanLain} onChange={set("penginapanLain")} required maxLength={60} />
          </label>
        )}
        <label>
          Nomor kamar
          <input value={f.kamar} onChange={set("kamar")} required maxLength={20} />
        </label>
        {galat && <p className="aspirasi__err">{galat}</p>}
        <div className="aspirasi__submit">
          <button className="btn" disabled={busy}>
            {busy ? "Menyimpan…" : "Simpan Profil"}
          </button>
          <button type="button" className="btn btn--ghost-pink" onClick={batal}>
            Batal
          </button>
        </div>
      </form>
    </div>
  );
}

function FormPin({ selesai, batal }: { selesai: () => void; batal: () => void }) {
  const [f, setF] = useState({ lama: "", baru: "", baru2: "" });
  const [galat, setGalat] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((v) => ({ ...v, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    if (f.baru !== f.baru2) return setGalat("Konfirmasi PIN baru tidak sama.");
    setBusy(true);
    try {
      await kirim("/api/pulang/pin", { lama: f.lama, baru: f.baru });
      selesai();
    } catch (err) {
      setGalat((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const pinInput = (k: keyof typeof f, label: string) => (
    <label>
      {label}
      <input type="password" inputMode="numeric" pattern="\d{6}" maxLength={6} value={f[k]} onChange={set(k)} required />
    </label>
  );
  return (
    <div className="pl-card">
      <h2 className="pl-h2">Ubah PIN</h2>
      <form className="aspirasi__form" onSubmit={submit}>
        {pinInput("lama", "PIN saat ini")}
        <div className="aspirasi__row">
          {pinInput("baru", "PIN baru (6 angka)")}
          {pinInput("baru2", "Ulangi PIN baru")}
        </div>
        {galat && <p className="aspirasi__err">{galat}</p>}
        <div className="aspirasi__submit">
          <button className="btn" disabled={busy}>
            {busy ? "Menyimpan…" : "Simpan PIN"}
          </button>
          <button type="button" className="btn btn--ghost-pink" onClick={batal}>
            Batal
          </button>
        </div>
      </form>
    </div>
  );
}

type Teman = { saya: boolean; nama: string; status: string; penginapan: string; tiket: { status: string; dari: string; tujuan: string; tanggal: string } | null };

function DataCabang({ tutup }: { tutup: () => void }) {
  const [d, setD] = useState<{ cabang: string; anggota: Teman[] } | null>(null);
  const [galat, setGalat] = useState("");
  useEffect(() => {
    fetch("/api/pulang/cabang", { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        setD(j);
      })
      .catch((e) => setGalat(e.message || "Gagal memuat."));
  }, []);
  return (
    <div className="pl-card">
      <h2 className="pl-h2">Data Cabang</h2>
      {galat && <p className="aspirasi__err">{galat}</p>}
      {!d && !galat && <p className="pl-muted">Memuat…</p>}
      {d && (
        <>
          <p className="pl-muted">{d.cabang} · {d.anggota.length} peserta terdaftar</p>
          <ul className="pl-cab">
            {d.anggota.map((t, i) => (
              <li key={i} className={t.saya ? "is-saya" : ""}>
                <b>
                  {t.nama}
                  {t.saya && " (kamu)"}
                </b>
                <span>
                  {t.status} · {t.penginapan}
                </span>
                <small>
                  {t.tiket
                    ? `Tiket: ${labelStatus(t.tiket.status)} · ${labelDari(t.tiket.dari).split(" (")[0]}${t.tiket.tujuan ? ` → ${t.tiket.tujuan.split(" — ")[0].split(",")[0]}` : ""}${t.tiket.tanggal ? ` · ${t.tiket.tanggal.slice(8)}/${t.tiket.tanggal.slice(5, 7)}` : ""}`
                    : "Belum mengajukan tiket"}
                </small>
              </li>
            ))}
          </ul>
          <p className="pl-note">Hanya nama, status, penginapan, dan rute yang terlihat. Nomor WA, kamar, dan NIK tidak ditampilkan. Kalau ada bentrok, koordinasikan dengan cabangmu.</p>
        </>
      )}
      <button className="btn btn--ghost-pink" onClick={tutup}>
        Tutup
      </button>
    </div>
  );
}

const inisial = (n: string) =>
  n
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0]?.toUpperCase())
    .join("");

function Ikon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export default function PulangApp() {
  const [muat, setMuat] = useState(true);
  const [akun, setAkun] = useState<Akun | null>(null);
  const [tiket, setTiket] = useState<Tiket | null>(null);
  const [edit, setEdit] = useState(false);
  const [panel, setPanel] = useState<null | "profil" | "pin" | "cabang">(null);
  const [ok, setOk] = useState("");
  const [info, setInfo] = useState<{ judul: string; teks: string } | null>(null);
  const [galat, setGalat] = useState("");
  const [slotKeluar, setSlotKeluar] = useState<HTMLElement | null>(null);
  useEffect(() => setSlotKeluar(document.getElementById("pl-head-aksi")), []);

  async function segarkan() {
    setMuat(true);
    try {
      const r = await fetch("/api/pulang/saya", { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setAkun(j.akun);
      setTiket(j.tiket);
      setInfo(j.info ?? null);
    } catch (e) {
      setGalat((e as Error).message || "Gagal memuat.");
    } finally {
      setMuat(false);
    }
  }
  useEffect(() => {
    segarkan();
  }, []);

  async function keluar() {
    await kirim("/api/pulang/keluar");
    setAkun(null);
    setTiket(null);
  }

  if (muat) return <p className="pl-muted">Memuat…</p>;
  if (galat) return <p className="aspirasi__err">{galat}</p>;
  if (!akun) return <Gerbang selesai={segarkan} />;

  const tombolKeluar = slotKeluar
    ? createPortal(
        <button className="pl2-keluar" onClick={keluar} aria-label="Keluar" title="Keluar">
          <Ikon d="M14 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h10" />
        </button>,
        slotKeluar,
      )
    : null;
  const AKSI: [typeof panel, string, string][] = [
    ["profil", "Profil", "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"],
    ["pin", "Ganti PIN", "M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5zM12 15v2"],
    ["cabang", "Cabang", "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-3.6 3.1-6 7-6s7 2.4 7 6M16 4.5a3.5 3.5 0 0 1 0 6.5M22 20c0-2.8-1.7-4.8-4.2-5.6"],
  ];

  return (
    <div className="pl-grid pl2">
      {tombolKeluar}
      <div className="pl2-profil">
        <div className="pl2-profil__atas">
          <span className="pl2-avatar" aria-hidden="true">
            {inisial(akun.nama) || "?"}
          </span>
          <div className="pl2-profil__nama">
            <b>{akun.nama}</b>
            <span>{akun.cabang}</span>
          </div>
          <span className="pl2-chip">{akun.status}</span>
        </div>
        <div className="pl2-profil__inap">
          <Ikon d="M3 21V10l9-6 9 6v11M9 21v-6h6v6" />
          <span>
            {akun.penginapan}
            {akun.kamar && <> · Kamar {akun.kamar}</>}
          </span>
        </div>
      </div>

      <nav className="pl2-aksi" aria-label="Menu akun">
        {AKSI.map(([k, l, d]) => (
          <button key={k} onClick={() => setPanel(panel === k ? null : k)} className={panel === k ? "is-on" : ""} aria-pressed={panel === k}>
            <span>
              <Ikon d={d} />
            </span>
            {l}
          </button>
        ))}
      </nav>
      {ok && <p className="pl-info">{ok}</p>}
      {panel === "profil" && (
        <FormProfil
          akun={akun}
          batal={() => setPanel(null)}
          selesai={() => {
            setPanel(null);
            setOk("Profil diperbarui.");
            segarkan();
          }}
        />
      )}
      {panel === "cabang" && <DataCabang tutup={() => setPanel(null)} />}
      {panel === "pin" && (
        <FormPin
          batal={() => setPanel(null)}
          selesai={() => {
            setPanel(null);
            setOk("PIN diganti. Pakai PIN baru saat masuk berikutnya.");
          }}
        />
      )}

      {info && (
        <>
          <h2 className="pl2-sec">Pengumuman</h2>
          <Pengumuman info={info} />
        </>
      )}

      <h2 className="pl2-sec">Tiket kepulangan</h2>

      {tiket && !edit && <Status t={tiket} ubah={tiket.bisaUbah ? () => setEdit(true) : undefined} />}
      {!tiket && !edit && (
        <div className="pl2-kartu pl-cta">
          <span className="pl-cta__ic" aria-hidden="true"><Ikon d="M2 16l20-7-6 12-3-5-5-1zM13 16l9-7" /></span>
          <p className="pl-muted">Kamu belum mengajukan tiket kepulangan. Ajukan kalau kamu membutuhkannya. Data NIK baru diminta di langkah berikutnya.</p>
          <button className="btn" onClick={() => setEdit(true)}>
            Ajukan tiket kepulangan
          </button>
        </div>
      )}
      {edit && (
        <FormTiket
          awal={tiket}
          akun={akun}
          batal={() => setEdit(false)}
          selesai={(t) => {
            setTiket(t);
            setEdit(false);
          }}
        />
      )}

      <h2 className="pl2-sec">Butuh bantuan?</h2>
      <div className="pl2-bantuan">
        <a href={waTiket(`Halo Kak Mahdalena, saya ${akun.nama} (${akun.cabang}) ingin bertanya soal tiket kepulangan.`)} target="_blank" rel="noopener noreferrer">
          <span>
            <b>Kak Mahdalena</b>
            Jadwal, rute, atau perubahan rencana pulang
          </span>
          <Ikon d="M9 6l6 6-6 6" />
        </a>
        <a href={waUmar(`Halo Kak Umar, saya ${akun.nama} (${akun.cabang}) ada kendala soal akun.`)} target="_blank" rel="noopener noreferrer">
          <span>
            <b>Umar</b>
            Lupa PIN, salah nama, atau ganti cabang
          </span>
          <Ikon d="M9 6l6 6-6 6" />
        </a>
      </div>
    </div>
  );
}
