import { isAdmin } from "@/lib/auth";
import { bacaLog, catatCheckin, getCfgCheckin, hapusCheckin, semuaCheckin, setCfgCheckin, getInfo, setInfo, catat, hapusPeserta, hapusSemuaNik, normalWa, pendaftaranDibuka, pulangSiap, pulangTerbuka, resetPin, semuaData, ubahAkun, setPendaftaran, ubahMassal } from "@/lib/pulang";
import { json } from "@/lib/pulang-api";

export const dynamic = "force-dynamic";
const tolak = () => json({ error: "Tidak diizinkan." }, 401);

export async function GET() {
  if (!(await isAdmin())) return tolak();
  if (!pulangSiap()) return json({ aktif: false });
  const [data, buka, log, info, cfgCi, hadir] = await Promise.all([semuaData(false), pendaftaranDibuka(), bacaLog(), getInfo(), getCfgCheckin(), semuaCheckin()]);
  return json({ aktif: true, terbuka: pulangTerbuka(), buka, data, log, info, cfgCi, hadir });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return tolak();
  const b = await req.json().catch(() => ({}));
  const was: string[] = Array.isArray(b.was) ? b.was.map((w: unknown) => normalWa(String(w))).filter(Boolean) : [];
  switch (b.aksi) {
    case "ubah": {
      const n = await ubahMassal(was, b.ubah ?? {});
      if (b.ubah?.status) await catat(`ubah status ${n} tiket → ${b.ubah.status}`);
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
    case "info":
      await setInfo({ aktif: b.aktif, judul: b.judul, teks: b.teks });
      await catat(`ubah pengumuman (${b.aktif === false ? "dimatikan" : "aktif"})`);
      return json({ ok: true });
    case "cfgCheckin":
      await setCfgCheckin({ aktif: b.aktif, judul: b.judul, lat: b.lat, lng: b.lng, radius: b.radius, buka: b.buka, tutup: b.tutup });
      await catat(`atur check-in (${b.aktif === false ? "dimatikan" : "diatur"})`);
      return json({ ok: true });
    case "tandaiHadir":
      for (const w of was) await (b.hadir === false ? hapusCheckin(w) : catatCheckin(w, true));
      await catat(`${b.hadir === false ? "batal tandai" : "tandai hadir manual"} ${was.length} peserta`);
      return json({ ok: true });
    case "hapusCheckin":
      await hapusCheckin();
      await catat("hapus semua data check-in");
      return json({ ok: true });
    case "hapus":
      for (const w of was) await hapusPeserta(w);
      await catat(`hapus ${was.length} peserta`);
      return json({ ok: true });
    case "hapusNik":
      return json({ ok: true, n: await hapusSemuaNik() });
    default:
      return json({ error: "Aksi tidak dikenal." }, 400);
  }
}
