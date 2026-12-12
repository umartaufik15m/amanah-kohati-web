import type { Metadata } from "next";
import { isAdmin } from "@/lib/auth";
import { pulangSiap, pulangTerbuka } from "@/lib/pulang";
import PulangApp from "@/components/pulang/PulangApp";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Tiket Kepulangan Peserta Munas KOHATI XXVI",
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
        <p className="kicker kicker--pink">Munas KOHATI XXVI</p>
        <h1 className="pl-h1">Tiket Kepulangan Peserta</h1>
        <p className="pl-lead">Buat akun dengan nomor WhatsApp dan PIN, isi data kepulangan, lalu pantau status tiketmu di halaman ini.</p>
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
