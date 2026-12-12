"use client";

import type { Aspirasi } from "@/lib/aspirasi";
import AdminAspirasi from "./AdminAspirasi";
import AdminStatistik from "./AdminStatistik";
import AdminPulang from "./AdminPulang";

export default function AdminPanel({ aspirasi, galatAspirasi = [] }: { aspirasi: Aspirasi[]; galatAspirasi?: string[] }) {
  const keluar = async () => {
    await fetch("/api/admin/login", { method: "DELETE" });
    window.location.reload();
  };

  return (
    <main className="admin">
      <header className="admin__top">
        <div>
          <p className="kicker kicker--pink">Ruang Admin</p>
          <h1>Panel Admin</h1>
        </div>
        <div className="admin__actions">
          <a href="/" target="_blank" className="btn btn--ghost-pink btn--small">Lihat website ↗</a>
          <button onClick={keluar} className="btn btn--pink btn--small">Keluar</button>
        </div>
      </header>

      <AdminPulang />

      <AdminStatistik />

      <AdminAspirasi awal={aspirasi} galatAwal={galatAspirasi} />
    </main>
  );
}
