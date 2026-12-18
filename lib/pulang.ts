import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redis, redisAktif } from "@/lib/redis";
import { BADKO_CABANG, GELAR, PENGINAPAN, PENGINAPAN_LAIN, STATUS_PESERTA, STATUS_TIKET, TITIK_BERANGKAT, cariBadko, type StatusTiket } from "@/lib/pulang-data";

/**
 * Pendaftaran kepulangan peserta Munas.
 * Akun: nomor WA + PIN 6 digit (tanpa OTP). NIK dienkripsi AES-256-GCM sebelum disimpan.
 * Data di Upstash Redis:
 *   ak:pl:akun   hash  wa -> Akun (JSON)
 *   ak:pl:tiket  hash  wa -> Tiket (JSON, nik terenkripsi)
 *   ak:pl:gagal:<wa>  hitungan salah PIN (kedaluwarsa 15 menit)
 *   ak:pl:log    list  catatan ekspor & penghapusan NIK
 */
const K_AKUN = "ak:pl:akun";
const K_TIKET = "ak:pl:tiket";
const K_LOG = "ak:pl:log";
const K_BUKA = "ak:pl:buka";
const K_INFO = "ak:pl:info";
const K_SLOT = "ak:pl:slot";
const K_BLOKIR = "ak:pl:blokir"; // wa → waktu diblokir
const K_KELOMPOK = "ak:pl:kelompok"; // hanya untuk admin: wa → "amanah" | "koalisi"
export const KELOMPOK = ["amanah", "koalisi"] as const;

// ---------- kuota per cabang: satu Penuh dan satu Peninjau ----------
const STATUS_KUOTA = ["Penuh", "Peninjau"];
type IdSlot = { status: string; cabang: string; wa: string };
const kunciSlot = (x: { status: string; cabang: string }) => (STATUS_KUOTA.includes(x.status) ? `${x.status}|${x.cabang}` : null);
const pesanSlot = (status: string, cabang: string) =>
  `Kuota ${status} untuk ${cabang} sudah terisi. Satu cabang hanya satu ${status}. Silakan koordinasi dengan cabangmu. Kalau ada kekeliruan, hubungi Umar.`;

/** Isi ulang tabel kuota dari data akun (untuk akun yang dibuat sebelum aturan ini). */
export async function sinkronSlot() {
  const [h] = await redis([["HGETALL", K_AKUN]]);
  const arr = (h as string[]) ?? [];
  const cmds: (string | number)[][] = [];
  for (let i = 0; i < arr.length; i += 2) {
    const a = JSON.parse(arr[i + 1]) as Akun;
    const k = kunciSlot(a);
    if (k) cmds.push(["HSETNX", K_SLOT, k, a.wa]);
  }
  if (cmds.length) await redis(cmds);
}
async function slotKosong() {
  const [n] = await redis([["HLEN", K_SLOT]]);
  return Number(n) === 0;
}
/** Pindahkan kuota dari identitas lama ke baru. Mengembalikan pesan galat jika kuota baru sudah terisi orang lain. */
async function pindahSlot(lama: IdSlot | null, baru: IdSlot): Promise<string | null> {
  const kb = kunciSlot(baru);
  const kl = lama ? kunciSlot(lama) : null;
  if (kb && kb === kl) {
    if (lama!.wa !== baru.wa) await redis([["HSET", K_SLOT, kb, baru.wa]]);
    return null;
  }
  if (kb) {
    const [ok] = await redis([["HSETNX", K_SLOT, kb, baru.wa]]);
    if (ok !== 1) {
      const [pemegang] = await redis([["HGET", K_SLOT, kb]]);
      if (String(pemegang) !== baru.wa) return pesanSlot(baru.status, baru.cabang);
    }
  }
  if (kl) {
    const [pemegang] = await redis([["HGET", K_SLOT, kl]]);
    if (String(pemegang) === lama!.wa) await redis([["HDEL", K_SLOT, kl]]);
  }
  return null;
}

export type Info = { aktif: boolean; judul: string; teks: string };
export const INFO_AWAL: Info = {
  aktif: true,
  judul: "Pengumuman Panitia",
  teks: "Selamat sore, Ketum-ketum. 🌿\n\nJangan lupa makan, ya. Makanan sudah tersedia di ruang tengah, tepat setelah pintu resepsionis. Kalau belum tersedia, jangan sungkan bertanya ke panitia.\n\nHari ini kita fokus di forum sampai pemilihan di Pleno 4. **Jadwal kepulangan baru diumumkan setelah pemilihan selesai**, jadi belum ada keberangkatan sebelum Pleno 4. 🙏🏻\n\nPastikan datamu benar. Jadwal kepulangan dan rute bisa berubah sewaktu-waktu. Datamu aman, dan jangan lupa jaga kesehatan.\n\n#AmanahKOHATIUntukPerempuanIndonesia",
};
export async function getInfo(): Promise<Info> {
  const [raw] = await redis([["GET", K_INFO]]);
  if (!raw) return INFO_AWAL;
  try {
    return JSON.parse(String(raw)) as Info;
  } catch {
    return INFO_AWAL;
  }
}
export async function setInfo(i: Partial<Info>) {
  const lama = await getInfo();
  const baru: Info = {
    aktif: i.aktif ?? lama.aktif,
    judul: i.judul !== undefined ? bersih(i.judul, 80) : lama.judul,
    teks: i.teks !== undefined ? String(i.teks).slice(0, 2000) : lama.teks,
  };
  await redis([["SET", K_INFO, JSON.stringify(baru)]]);
}
export const COOKIE_PULANG = "amanah_pulang";
const MAX_AGE = 60 * 60 * 24 * 14;

export const pulangSiap = () => redisAktif();

/** Halaman publik hanya aktif bila env PULANG_AKTIF=1 (sengaja disembunyikan sampai hasil Munas). */
export const pulangTerbuka = () => process.env.PULANG_AKTIF === "1";

export type Akun = {
  wa: string;
  nama: string;
  badko: string;
  cabang: string;
  status: string;
  penginapan: string;
  kamar: string;
  pin: string; // salt:hash
  dibuat: string;
};
export type AkunPublik = Omit<Akun, "pin">;

export type Tiket = {
  dari: string;
  tujuan: string; // bandara "KODE — Nama, Kota" / kota bebas
  tanggal: string; // YYYY-MM-DD
  namaKtp: string;
  gelar: string;
  tanggalLahir?: string; // YYYY-MM-DD
  nik: string; // terenkripsi
  catatan: string;
  status: StatusTiket;
  alasan?: string;
  maskapai?: string;
  kodeBooking?: string;
  jadwal?: string; // lama, teks bebas
  tanggalTetap?: string; // YYYY-MM-DD, ditetapkan admin
  jam?: string; // HH:MM WIB, ditetapkan admin
  nomorPerjalanan?: string; // no. penerbangan / kapal / bus
  modaTetap?: string; // moda yang ditetapkan admin (bisa beda dari pengajuan)
  tujuanTetap?: string; // tujuan yang ditetapkan admin
  catatanAdmin?: string;
  dibuat: string;
  diperbarui: string;
};

// ---------- utilitas ----------
export function normalWa(v: string) {
  let d = String(v || "").replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return /^628\d{7,12}$/.test(d) ? d : "";
}
export const bersih = (v: unknown, max: number) =>
  String(v ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

function rahasia() {
  return process.env.PULANG_SECRET || process.env.ADMIN_PASSWORD || "";
}
function kunciNik() {
  return createHash("sha256").update("nik:" + (process.env.NIK_KEY || rahasia())).digest();
}
export function enkripNik(nik: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", kunciNik(), iv);
  const enc = Buffer.concat([c.update(nik, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64")).join(".");
}
export function dekripNik(s: string) {
  if (!s) return "";
  try {
    const [iv, tag, enc] = s.split(".").map((x) => Buffer.from(x, "base64"));
    const d = createDecipheriv("aes-256-gcm", kunciNik(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
  } catch {
    return "";
  }
}
export const samarkanNik = (nik: string) => (nik ? nik.slice(0, 4) + "••••••••" + nik.slice(-4) : "");

function hashPin(pin: string, salt = randomBytes(16).toString("hex")) {
  return `${salt}:${scryptSync(pin, salt, 32).toString("hex")}`;
}
function pinCocok(pin: string, simpan: string) {
  const [salt, h] = simpan.split(":");
  if (!salt || !h) return false;
  const a = Buffer.from(scryptSync(pin, salt, 32).toString("hex"));
  const b = Buffer.from(h);
  return a.length === b.length && timingSafeEqual(a, b);
}

// ---------- sesi peserta ----------
const tanda = (v: string) => createHmac("sha256", "pulang:" + rahasia()).update(v).digest("hex");
export function buatSesi(wa: string) {
  const exp = String(Date.now() + MAX_AGE * 1000);
  return `${wa}.${exp}.${tanda(wa + "." + exp)}`;
}
export async function waDariSesi() {
  const v = (await cookies()).get(COOKIE_PULANG)?.value || "";
  const [wa, exp, sig] = v.split(".");
  if (!wa || !exp || !sig || Number(exp) < Date.now() || !rahasia()) return "";
  const a = Buffer.from(sig);
  const b = Buffer.from(tanda(wa + "." + exp));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return "";
  const [blk] = await redis([["HEXISTS", K_BLOKIR, wa]]);
  return Number(blk) === 1 ? "" : wa;
}
export const opsiCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: MAX_AGE,
};

// ---------- pendaftaran dibuka / ditutup (oleh admin) ----------
export async function pendaftaranDibuka() {
  const [v] = await redis([["GET", K_BUKA]]);
  return v !== "0";
}
export async function setPendaftaran(buka: boolean) {
  await redis([["SET", K_BUKA, buka ? "1" : "0"]]);
}

// ---------- akun ----------
export function validasiAkun(b: Record<string, unknown>) {
  const wa = normalWa(String(b.wa ?? ""));
  const nama = bersih(b.nama, 80);
  const cabang = bersih(b.cabang, 100);
  const status = bersih(b.status, 20);
  let penginapan = bersih(b.penginapan, 40);
  const kamar = bersih(b.kamar, 20);
  const pin = String(b.pin ?? "");
  if (!wa) return { galat: "Nomor WhatsApp tidak valid." };
  if (nama.length < 3) return { galat: "Nama wajib diisi." };
  if (!BADKO_CABANG.some((x) => x.cabang.includes(cabang))) return { galat: "Pilih asal cabang dari daftar." };
  if (!(STATUS_PESERTA as readonly string[]).includes(status)) return { galat: "Pilih status peserta." };
  if (penginapan === PENGINAPAN_LAIN) {
    const lain = bersih(b.penginapanLain, 60);
    if (lain.length < 3) return { galat: "Tulis nama penginapanmu." };
    penginapan = `${PENGINAPAN_LAIN}: ${lain}`;
  } else if (!(PENGINAPAN as readonly string[]).includes(penginapan)) return { galat: "Pilih penginapan." };
  if (!kamar) return { galat: "Nomor kamar wajib diisi." };
  if (!/^\d{6}$/.test(pin)) return { galat: "PIN harus 6 digit angka." };
  return { data: { wa, nama, cabang, badko: cariBadko(cabang), status, penginapan, kamar, pin } };
}

export async function daftarAkun(d: { wa: string; nama: string; cabang: string; badko: string; status: string; penginapan: string; kamar: string; pin: string }) {
  const akun: Akun = { ...d, pin: hashPin(d.pin), dibuat: new Date().toISOString() };
  const [ada] = await redis([["HEXISTS", K_AKUN, d.wa]]);
  if (Number(ada) === 1) return { ok: false as const, galat: "Nomor WA ini sudah terdaftar. Silakan masuk dengan PIN.", kode: 409 };
  if (await slotKosong()) await sinkronSlot();
  const g = await pindahSlot(null, { status: d.status, cabang: d.cabang, wa: d.wa });
  if (g) return { ok: false as const, galat: g, kode: 409 };
  const [ok] = await redis([["HSETNX", K_AKUN, d.wa, JSON.stringify(akun)]]);
  if (ok !== 1) {
    await pindahSlot({ status: d.status, cabang: d.cabang, wa: d.wa }, { status: "-", cabang: "-", wa: d.wa });
    return { ok: false as const, galat: "Nomor WA ini sudah terdaftar. Silakan masuk dengan PIN.", kode: 409 };
  }
  return { ok: true as const };
}

export async function masuk(waMentah: string, pin: string): Promise<{ ok: true; wa: string } | { ok: false; galat: string }> {
  const wa = normalWa(waMentah);
  if (!wa || !/^\d{6}$/.test(pin)) return { ok: false, galat: "Nomor WA atau PIN salah." };
  const kGagal = `ak:pl:gagal:${wa}`;
  const [gagal, raw] = await redis([["GET", kGagal], ["HGET", K_AKUN, wa]]);
  if (Number(gagal) >= 5) return { ok: false, galat: "Terlalu banyak percobaan. Coba lagi 15 menit lagi, atau hubungi Umar." };
  const akun = raw ? (JSON.parse(String(raw)) as Akun) : null;
  if (!akun || !pinCocok(pin, akun.pin)) {
    await redis([["INCR", kGagal], ["EXPIRE", kGagal, 900]]);
    return { ok: false, galat: "Nomor WA atau PIN salah." };
  }
  await redis([["DEL", kGagal]]);
  const [blk] = await redis([["HEXISTS", K_BLOKIR, wa]]);
  if (Number(blk) === 1) return { ok: false, galat: "Akun ini telah diblokir." };
  return { ok: true, wa };
}

export async function ubahPin(wa: string, lama: string, baru: string): Promise<string | null> {
  if (!/^\d{6}$/.test(baru)) return "PIN baru harus 6 digit angka.";
  const cek = await masuk(wa, lama);
  if (!cek.ok) return "PIN lama salah.";
  await resetPin(wa, baru);
  return null;
}

export async function getAkun(wa: string): Promise<AkunPublik | null> {
  const [raw] = await redis([["HGET", K_AKUN, wa]]);
  if (!raw) return null;
  const { pin: _pin, ...rest } = JSON.parse(String(raw)) as Akun;
  return rest;
}

export async function resetPin(wa: string, pinBaru: string) {
  const [raw] = await redis([["HGET", K_AKUN, wa]]);
  if (!raw) return false;
  const a = JSON.parse(String(raw)) as Akun;
  a.pin = hashPin(pinBaru);
  await redis([["HSET", K_AKUN, wa, JSON.stringify(a)], ["DEL", `ak:pl:gagal:${wa}`]]);
  return true;
}

export async function ubahAkun(wa: string, isi: { nama?: string; cabang?: string; status?: string; waBaru?: string; penginapan?: string; penginapanLain?: string; kamar?: string }) {
  const [raw] = await redis([["HGET", K_AKUN, wa]]);
  if (!raw) return "Akun tidak ditemukan.";
  const a = JSON.parse(String(raw)) as Akun;
  const lama: IdSlot = { status: a.status, cabang: a.cabang, wa: a.wa };
  if (isi.penginapan !== undefined) {
    if (isi.penginapan === PENGINAPAN_LAIN) {
      const lain = bersih(isi.penginapanLain, 60);
      if (lain.length < 3) return "Tulis nama penginapannya.";
      a.penginapan = `${PENGINAPAN_LAIN}: ${lain}`;
    } else if ((PENGINAPAN as readonly string[]).includes(isi.penginapan)) a.penginapan = isi.penginapan;
    else if (isi.penginapan.startsWith(`${PENGINAPAN_LAIN}: `)) a.penginapan = bersih(isi.penginapan, 70);
    else return "Penginapan tidak valid.";
  }
  if (isi.kamar !== undefined) {
    const k = bersih(isi.kamar, 20);
    if (!k) return "Nomor kamar wajib diisi.";
    a.kamar = k;
  }
  if (isi.cabang !== undefined) {
    const c = bersih(isi.cabang, 100);
    if (!BADKO_CABANG.some((x) => x.cabang.includes(c))) return "Pilih asal cabang dari daftar.";
    a.cabang = c;
    a.badko = cariBadko(c);
  }
  if (isi.status !== undefined) {
    if (!(STATUS_PESERTA as readonly string[]).includes(isi.status)) return "Pilih status peserta.";
    a.status = isi.status;
  }
  if (isi.nama !== undefined) {
    const n = bersih(isi.nama, 80);
    if (n.length < 3) return "Nama wajib diisi.";
    a.nama = n;
  }
  const waBaru = isi.waBaru ? normalWa(isi.waBaru) : wa;
  if (isi.waBaru && !waBaru) return "Nomor WhatsApp tidak valid.";
  if (await slotKosong()) await sinkronSlot();
  const gSlot = await pindahSlot(lama, { status: a.status, cabang: a.cabang, wa: waBaru });
  if (gSlot) return gSlot;
  if (waBaru === wa) {
    await redis([["HSET", K_AKUN, wa, JSON.stringify(a)]]);
    return null;
  }
  // ganti nomor WA: pindahkan akun dan tiket ke kunci baru
  a.wa = waBaru;
  const [ok] = await redis([["HSETNX", K_AKUN, waBaru, JSON.stringify(a)]]);
  if (ok !== 1) {
    await pindahSlot({ status: a.status, cabang: a.cabang, wa: waBaru }, lama);
    return "Nomor itu sudah dipakai akun lain.";
  }
  const [tiket, kel] = await redis([["HGET", K_TIKET, wa], ["HGET", K_KELOMPOK, wa]]);
  const cmds: (string | number)[][] = [["HDEL", K_AKUN, wa], ["DEL", `ak:pl:gagal:${wa}`], ["DEL", `ak:pl:gagal:${waBaru}`]];
  if (tiket) cmds.unshift(["HSET", K_TIKET, waBaru, String(tiket)], ["HDEL", K_TIKET, wa]);
  if (kel) cmds.unshift(["HSET", K_KELOMPOK, waBaru, String(kel)], ["HDEL", K_KELOMPOK, wa]);
  const [blk] = await redis([["HGET", K_BLOKIR, wa]]);
  if (blk) cmds.unshift(["HSET", K_BLOKIR, waBaru, String(blk)], ["HDEL", K_BLOKIR, wa]);
  await redis(cmds);
  return null;
}

// ---------- tiket ----------
const BISA_DIUBAH: StatusTiket[] = ["Terdaftar", "Terverifikasi", "Ditolak"];

export async function getTiket(wa: string): Promise<Tiket | null> {
  const [raw] = await redis([["HGET", K_TIKET, wa]]);
  return raw ? (JSON.parse(String(raw)) as Tiket) : null;
}

export function validasiTiket(b: Record<string, unknown>) {
  const dari = bersih(b.dari, 20);
  const tujuan = bersih(b.tujuan, 120);
  const tanggal = bersih(b.tanggal, 10);
  const namaKtp = bersih(b.namaKtp, 80);
  const gelar = bersih(b.gelar, 4);
  const tanggalLahir = bersih(b.tanggalLahir, 10);
  const nik = String(b.nik ?? "").replace(/\D/g, "");
  const catatan = bersih(b.catatan, 300);
  if (!TITIK_BERANGKAT.some((t) => t.id === dari)) return { galat: "Pilih titik keberangkatan." };
  if (dari !== "lainnya" && !tujuan) return { galat: "Tujuan wajib diisi." };
  if (dari !== "lainnya" && !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return { galat: "Tanggal pulang wajib diisi." };
  if (namaKtp.length < 3) return { galat: "Nama sesuai KTP wajib diisi." };
  if (!(GELAR as readonly string[]).includes(gelar)) return { galat: "Pilih sapaan (Nn/Ny/Tn)." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalLahir) || tanggalLahir < "1940-01-01" || tanggalLahir > "2015-12-31") return { galat: "Tanggal lahir wajib diisi dengan benar." };
  if (!/^\d{16}$/.test(nik)) return { galat: "NIK harus 16 digit angka." };
  if (b.setuju !== true) return { galat: "Centang persetujuan penggunaan data." };
  return { data: { dari, tujuan, tanggal, namaKtp, gelar, tanggalLahir, nik, catatan } };
}

/** Admin mengisi / mengubah tiket atas nama peserta. NIK boleh kosong (dipertahankan bila sudah ada). Status & isian admin dipertahankan. */
export async function adminSimpanTiket(wa: string, b: Record<string, unknown>) {
  const [ak] = await redis([["HEXISTS", K_AKUN, wa]]);
  if (Number(ak) !== 1) return { galat: "Akun tidak ditemukan." };
  const dari = bersih(b.dari, 20);
  const tujuan = bersih(b.tujuan, 120);
  const tanggal = bersih(b.tanggal, 10);
  const namaKtp = bersih(b.namaKtp, 80);
  const gelar = (GELAR as readonly string[]).includes(String(b.gelar)) ? String(b.gelar) : "Nn";
  const tl = bersih(b.tanggalLahir, 10);
  const tanggalLahir = /^\d{4}-\d{2}-\d{2}$/.test(tl) ? tl : "";
  const nik = String(b.nik ?? "").replace(/\D/g, "");
  const catatan = bersih(b.catatan, 300);
  if (!TITIK_BERANGKAT.some((t) => t.id === dari)) return { galat: "Pilih moda / titik keberangkatan." };
  if (dari !== "lainnya" && !tujuan) return { galat: "Tujuan wajib diisi." };
  if (tanggal && !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return { galat: "Format tanggal tidak valid." };
  if (namaKtp.length < 3) return { galat: "Nama sesuai KTP wajib diisi." };
  if (nik && !/^\d{16}$/.test(nik)) return { galat: "NIK harus 16 digit angka (atau kosongkan)." };
  const lama = await getTiket(wa);
  const now = new Date().toISOString();
  const t: Tiket = lama
    ? { ...lama, dari, tujuan, tanggal, namaKtp, gelar, tanggalLahir: tanggalLahir || lama.tanggalLahir, catatan, nik: nik ? enkripNik(nik) : lama.nik, diperbarui: now }
    : { dari, tujuan, tanggal, namaKtp, gelar, tanggalLahir: tanggalLahir || undefined, catatan, nik: nik ? enkripNik(nik) : "", status: "Terdaftar", dibuat: now, diperbarui: now };
  await redis([["HSET", K_TIKET, wa, JSON.stringify(t)]]);
  return { ok: true, baru: !lama };
}

/** Admin mengisi tanggal lahir saja (tiket harus sudah ada). */
export async function setTanggalLahir(wa: string, tanggal: string) {
  if (tanggal && (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || tanggal < "1940-01-01" || tanggal > "2015-12-31")) return "Tanggal lahir tidak valid.";
  const t = await getTiket(wa);
  if (!t) return "Peserta belum punya tiket.";
  t.tanggalLahir = tanggal || undefined;
  await redis([["HSET", K_TIKET, wa, JSON.stringify(t)]]);
  return null;
}

export async function simpanTiket(wa: string, d: { dari: string; tujuan: string; tanggal: string; namaKtp: string; gelar: string; tanggalLahir: string; nik: string; catatan: string }) {
  const lama = await getTiket(wa);
  if (lama && !BISA_DIUBAH.includes(lama.status)) return { galat: `Tiket sudah berstatus "${lama.status}" dan tidak bisa diubah. Hubungi Kak Mahdalena (PIC tiket kepulangan).` };
  const now = new Date().toISOString();
  const t: Tiket = { ...d, nik: enkripNik(d.nik), status: "Terdaftar", dibuat: lama?.dibuat ?? now, diperbarui: now };
  await redis([["HSET", K_TIKET, wa, JSON.stringify(t)]]);
  return { ok: true };
}

/** Bentuk tiket yang aman untuk peserta: NIK disamarkan. */
export function tiketPublik(t: Tiket | null) {
  if (!t) return null;
  return { ...t, nik: samarkanNik(dekripNik(t.nik)), bisaUbah: BISA_DIUBAH.includes(t.status) };
}

// ---------- admin ----------
export type Baris = AkunPublik & { tiket: (Omit<Tiket, "nik"> & { nik: string }) | null; kelompok?: string; diblokir?: boolean };

export async function semuaData(nikLengkap = false): Promise<Baris[]> {
  const [a, t, kl, bl] = await redis([["HGETALL", K_AKUN], ["HGETALL", K_TIKET], ["HGETALL", K_KELOMPOK], ["HKEYS", K_BLOKIR]]);
  const blokir = new Set(((bl as string[]) ?? []).map(String));
  const kel = new Map<string, string>();
  const arrK = (kl as string[]) ?? [];
  for (let i = 0; i < arrK.length; i += 2) kel.set(arrK[i], arrK[i + 1]);
  const akun = new Map<string, Akun>();
  const arrA = (a as string[]) ?? [];
  for (let i = 0; i < arrA.length; i += 2) {
    try {
      akun.set(arrA[i], JSON.parse(arrA[i + 1]));
    } catch {}
  }
  const tiket = new Map<string, Tiket>();
  const arrT = (t as string[]) ?? [];
  for (let i = 0; i < arrT.length; i += 2) {
    try {
      tiket.set(arrT[i], JSON.parse(arrT[i + 1]));
    } catch {}
  }
  const out: Baris[] = [];
  for (const [wa, ak] of akun) {
    const { pin: _p, ...pub } = ak;
    const tk = tiket.get(wa);
    let nik = "";
    if (tk?.nik) {
      const plain = dekripNik(tk.nik);
      nik = nikLengkap ? plain : samarkanNik(plain);
    }
    out.push({ ...pub, tiket: tk ? { ...tk, nik } : null, kelompok: kel.get(wa) || "", diblokir: blokir.has(wa) });
  }
  return out.sort((x, y) => x.dibuat.localeCompare(y.dibuat));
}

export async function ubahMassal(was: string[], ubah: { status?: string; alasan?: string; maskapai?: string; kodeBooking?: string; jadwal?: string; catatanAdmin?: string; tanggalTetap?: string; jam?: string; nomorPerjalanan?: string; modaTetap?: string; tujuanTetap?: string }) {
  if (ubah.status && !(STATUS_TIKET as readonly string[]).includes(ubah.status)) return 0;
  const raws = await redis(was.map((w) => ["HGET", K_TIKET, w]));
  const now = new Date().toISOString();
  const cmds: (string | number)[][] = [];
  raws.forEach((raw, i) => {
    if (!raw) return;
    const t = JSON.parse(String(raw)) as Tiket;
    if (ubah.status) t.status = ubah.status as StatusTiket;
    for (const k of ["alasan", "maskapai", "kodeBooking", "jadwal", "catatanAdmin", "nomorPerjalanan", "tujuanTetap"] as const) {
      if (ubah[k] !== undefined) t[k] = bersih(ubah[k], 200) || undefined;
    }
    if (ubah.tanggalTetap !== undefined) t.tanggalTetap = /^\d{4}-\d{2}-\d{2}$/.test(ubah.tanggalTetap) ? ubah.tanggalTetap : undefined;
    if (ubah.modaTetap !== undefined) t.modaTetap = TITIK_BERANGKAT.some((x) => x.id === ubah.modaTetap) ? ubah.modaTetap : undefined;
    if (ubah.jam !== undefined) t.jam = /^\d{2}:\d{2}$/.test(ubah.jam) ? ubah.jam : undefined;
    t.diperbarui = now;
    cmds.push(["HSET", K_TIKET, was[i], JSON.stringify(t)]);
  });
  if (cmds.length) await redis(cmds);
  return cmds.length;
}

/** Tandai kelompok peserta (khusus admin, tidak terlihat peserta). nilai kosong = hapus tanda. */
export async function tandaiKelompok(was: string[], nilai: string) {
  if (nilai && !(KELOMPOK as readonly string[]).includes(nilai)) return 0;
  if (!was.length) return 0;
  await redis(was.map((w) => (nilai ? ["HSET", K_KELOMPOK, w, nilai] : ["HDEL", K_KELOMPOK, w])));
  return was.length;
}

/** Blokir / buka blokir akun peserta. Akun yang diblokir tidak bisa masuk dan sesinya langsung tidak berlaku. */
export async function setBlokir(was: string[], blokir: boolean) {
  if (!was.length) return 0;
  const now = new Date().toISOString();
  await redis(was.map((w) => (blokir ? ["HSET", K_BLOKIR, w, now] : ["HDEL", K_BLOKIR, w])));
  return was.length;
}

export async function hapusPeserta(wa: string) {
  const [raw] = await redis([["HGET", K_AKUN, wa]]);
  if (raw) {
    const a = JSON.parse(String(raw)) as Akun;
    await pindahSlot({ status: a.status, cabang: a.cabang, wa }, { status: "-", cabang: "-", wa });
  }
  await redis([["HDEL", K_AKUN, wa], ["HDEL", K_TIKET, wa], ["HDEL", K_KELOMPOK, wa], ["HDEL", K_BLOKIR, wa]]);
}

/** Menghapus NIK dari semua tiket (setelah perjalanan selesai). */
export async function hapusSemuaNik() {
  const [t] = await redis([["HGETALL", K_TIKET]]);
  const arr = (t as string[]) ?? [];
  const cmds: (string | number)[][] = [];
  for (let i = 0; i < arr.length; i += 2) {
    const tk = JSON.parse(arr[i + 1]) as Tiket;
    if (!tk.nik) continue;
    tk.nik = "";
    cmds.push(["HSET", K_TIKET, arr[i], JSON.stringify(tk)]);
  }
  cmds.push(["LPUSH", K_LOG, `${new Date().toISOString()} · hapus semua NIK (${cmds.length} tiket)`]);
  await redis(cmds);
  return cmds.length - 1;
}

export async function catat(pesan: string) {
  await redis([["LPUSH", K_LOG, `${new Date().toISOString()} · ${pesan}`], ["LTRIM", K_LOG, 0, 199]]);
}
export async function bacaLog() {
  const [l] = await redis([["LRANGE", K_LOG, 0, 49]]);
  return (l as string[]) ?? [];
}


/** Data teman satu cabang: tanpa WA, tanpa kamar, tanpa NIK. */
export async function temanCabang(cabang: string, waSendiri: string) {
  const semua = await semuaData(false);
  return semua
    .filter((r) => r.cabang === cabang)
    .map((r) => ({
      saya: r.wa === waSendiri,
      nama: r.nama,
      status: r.status,
      penginapan: r.penginapan.startsWith(`${PENGINAPAN_LAIN}: `) ? "Lainnya" : r.penginapan,
      tiket: r.tiket ? { status: r.tiket.status, dari: r.tiket.modaTetap || r.tiket.dari, tujuan: r.tiket.tujuanTetap || r.tiket.tujuan, tanggal: r.tiket.tanggalTetap || r.tiket.tanggal } : null,
    }))
    .sort((x, y) => Number(y.saya) - Number(x.saya) || x.nama.localeCompare(y.nama));
}
