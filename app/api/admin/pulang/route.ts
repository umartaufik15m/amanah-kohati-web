import { randomInt } from "node:crypto";
import { labelStatus } from "@/lib/pulang-data";
import { isAdmin } from "@/lib/auth";
import { bacaLog, getInfo, setInfo, catat, hapusPeserta, hapusSemuaNik, normalWa, pendaftaranDibuka, pulangSiap, pulangTerbuka, resetPin, semuaData, ubahAkun, setPendaftaran, ubahMassal, tandaiKelompok, adminSimpanTiket, daftarAkun, validasiAkun, setBlokir, setTanggalLahir } from "@/lib/pulang";
import { json } from "@/lib/pulang-api";

export const dynamic = "force-dynamic";
const tolak = () => json({ error: "Tidak diizinkan." }, 401);

export async function GET() {
  if (!(await isAdmin())) return tolak();
  if (!pulangSiap()) return json({ aktif: false });
  const [data, buka, log, info] = await Promise.all([semuaData(false), pendaftaranDibuka(), bacaLog(), getInfo()]);
  return json({ aktif: true, terbuka: pulangTerbuka(), buka, data, log, info });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return tolak();
  const b = await req.json().catch(() => ({}));
  const was: string[] = Array.isArray(b.was) ? b.was.map((w: unknown) => normalWa(String(w))).filter(Boolean) : [];
  switch (b.aksi) {
    case "ubah": {
      const n = await ubahMassal(was, b.ubah ?? {});
      if (b.ubah?.status) await catat(`ubah status ${n} tiket → ${labelStatus(b.ubah.status)}`);
      return json({ ok: true, n });
    }
    case "ekspor": {
      const semua = await semuaData(true);
      const pilih = new Set(was);
      const data = semua.filter((r) => pilih.has(r.wa));
      await catat(`ekspor ${data.length} data (dengan NIK)`);
      return json({ ok: true, data });
    }
    case "buka":
      await setPendaftaran(Boolean(b.buka));
      await catat(b.buka ? "pendaftaran dibuka" : "pendaftaran ditutup");
      return json({ ok: true });
    case "resetPin": {
      const pin = String(b.pin ?? "");
      if (was.length !== 1 || !/^\d{6}$/.test(pin)) return json({ error: "Data tidak valid." }, 400);
      const ok = await resetPin(was[0], pin);
      if (ok) await catat(`reset PIN ${was[0].slice(0, 5)}••••`);
      return json({ ok });
    }
    case "ubahAkun": {
      if (was.length !== 1) return json({ error: "Data tidak valid." }, 400);
      const gagal = await ubahAkun(was[0], { nama: b.nama, cabang: b.cabang, status: b.status, waBaru: b.waBaru, penginapan: b.penginapan, penginapanLain: b.penginapanLain, kamar: b.kamar });
      if (gagal) return json({ error: gagal }, 400);
      await catat(`ubah data akun ${was[0].slice(0, 5)}••••${b.waBaru ? " (nomor WA diganti)" : ""}`);
      return json({ ok: true });
    }
    case "statusPeserta": {
      const gagal: string[] = [];
      let n = 0;
      for (const w of was) {
        const g = await ubahAkun(w, { status: String(b.status ?? "") });
        if (g) gagal.push(g);
        else n++;
      }
      await catat(`ubah status peserta ${n} akun → ${b.status}`);
      return json({ ok: true, n, gagal: [...new Set(gagal)] });
    }
    case "buatAkun": {
      const pin = /^\d{6}$/.test(String(b.pin ?? "")) ? String(b.pin) : String(randomInt(0, 1_000_000)).padStart(6, "0");
      const v = validasiAkun({ ...b, pin });
      if (!v.data) return json({ error: v.galat }, 400);
      const h = await daftarAkun(v.data);
      if (!h.ok) return json({ error: h.galat }, h.kode);
      await catat(`buat akun baru oleh admin: ${v.data.nama} (${v.data.cabang.replace(/^Kohati (HMI )?Cabang /, "")})`);
      return json({ ok: true, wa: v.data.wa, pin });
    }
    case "isiTiket": {
      if (was.length !== 1) return json({ error: "Data tidak valid." }, 400);
      const h = await adminSimpanTiket(was[0], b.tiket ?? {});
      if (h.galat) return json({ error: h.galat }, 400);
      await catat(`${h.baru ? "isi" : "ubah"} tiket oleh admin untuk ${was[0].slice(0, 5)}••••`);
      return json({ ok: true });
    }
    case "info":
      await setInfo({ aktif: b.aktif, judul: b.judul, teks: b.teks });
      await catat(`ubah pengumuman (${b.aktif === false ? "dimatikan" : "aktif"})`);
      return json({ ok: true });
    case "hapus":
      for (const w of was) await hapusPeserta(w);
      await catat(`hapus ${was.length} peserta`);
      return json({ ok: true });
    case "tanggalLahir": {
      if (was.length !== 1) return json({ error: "Data tidak valid." }, 400);
      const g = await setTanggalLahir(was[0], String(b.tanggal ?? ""));
      if (g) return json({ error: g }, 400);
      return json({ ok: true });
    }
    case "blokir": {
      const n = await setBlokir(was, !!b.nilai);
      await catat(`${b.nilai ? "blokir" : "buka blokir"} ${n} akun`);
      return json({ ok: true, n });
    }
    case "kelompok": {
      const n = await tandaiKelompok(was, String(b.nilai ?? ""));
      await catat(`tandai ${n} peserta → ${b.nilai === "amanah" ? "Tim Amanah" : b.nilai === "koalisi" ? "Koalisi" : "tanpa tanda"}`);
      return json({ ok: true, n });
    }
    case "hapusNik":
      return json({ ok: true, n: await hapusSemuaNik() });
    default:
      return json({ error: "Aksi tidak dikenal." }, 400);
  }
}
