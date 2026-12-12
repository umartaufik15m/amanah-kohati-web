import type { Metadata } from "next";
import { isAdmin } from "@/lib/auth";
import { pulangSiap, pulangTerbuka } from "@/lib/pulang";
import PulangApp from "@/components/pulang/PulangApp";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Dashboard Peserta MUNAS KOHATI XXVI",
  robots: { index: false, follow: false },
};

export default async function PulangPage() {
  const admin = await isAdmin();
  const terbuka = pulangTerbuka();
  return (
    <main className="pl">
      <header className="pl-head">
        <span className="pl-brand">Munas KOHATI XXVI · Bandar Lampung</span>
      </header>
      <section className="container container--article pl-body">
        <p className="kicker kicker--pink">Bandar Lampung</p>
        <h1 className="pl-h1">Dashboard Peserta MUNAS KOHATI XXVI</h1>
        <p className="pl-lead">Satu akun untuk memantau semua kebutuhanmu selama Munas: profil dan penginapan, pengajuan tiket kepulangan beserta status dan jadwalnya, data peserta dari cabangmu, pengumuman panitia, dan check-in kehadiran bagi peserta Penuh. Buat akun dengan nomor WhatsApp dan PIN, lalu semuanya bisa kamu pantau di sini.</p>
        {!terbuka && admin && <p className="admin__warn">Mode uji coba admin: halaman ini belum dibuka untuk umum (PULANG_AKTIF belum diset).</p>}
        {!pulangSiap() ? (
          <p className="admin__warn">Penyimpanan belum aktif.</p>
        ) : terbuka || admin ? (
          <PulangApp />
        ) : (
          <div className="pl-card">
            <b>Pendaftaran belum dibuka.</b>
            <p className="pl-muted">Informasi akan diumumkan oleh panitia.</p>
          </div>
        )}
      </section>
    </main>
  );
}
