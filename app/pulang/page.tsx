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
        <div className="pl-head__in">
          <span className="pl-head__mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></svg>
          </span>
          <div>
            <h1 className="pl-head__t">Dashboard peserta</h1>
            <span className="pl-brand">Munas KOHATI XXVI · Bandar Lampung</span>
          </div>
          <div id="pl-head-aksi" className="pl-head__aksi" />
        </div>
      </header>
      <section className="pl-body">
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
