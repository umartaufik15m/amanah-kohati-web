"use client";

import AdminPulang from "./AdminPulang";

export default function AdminPanel() {
  const keluar = async () => {
    await fetch("/api/admin/login", { method: "DELETE" });
    window.location.reload();
  };

  return (
    <main className="pd pd-gelap">
      <header className="pd-top">
        <div className="pd-top__in">
          <div>
            <h1>Data Kepulangan Peserta</h1>
            <span>Munas KOHATI XXVI · Bandar Lampung</span>
          </div>
          <button onClick={keluar} className="pd-btn pd-btn--ghost">
            Keluar
          </button>
        </div>
      </header>
      <AdminPulang />
    </main>
  );
}
