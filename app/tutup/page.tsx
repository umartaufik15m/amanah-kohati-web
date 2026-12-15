import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sedang perbaikan server",
  robots: { index: false, follow: false },
};

export default function Tutup() {
  return (
    <main className="tutup">
      <div className="tutup__kartu">
        <h1>Sedang perbaikan server</h1>
        <p>Website sedang dalam perbaikan dan untuk sementara tidak bisa diakses. Silakan coba lagi nanti.</p>
      </div>
    </main>
  );
}
