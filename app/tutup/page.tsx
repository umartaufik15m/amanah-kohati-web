import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Amanah KOHATI",
  robots: { index: false, follow: false },
};

export default function Tutup() {
  return (
    <main className="tutup">
      <div className="tutup__kartu">
        <img src="/images/logo-header.png" alt="Amanah KOHATI" width={200} height={92} />
        <h1>Sedang istirahat sejenak</h1>
        <p>Website Amanah KOHATI ditutup sementara. Terima kasih untuk setiap dukungan dan langkah bersama.</p>
        <small>#AmanahKOHATIUntukPerempuanIndonesia</small>
      </div>
    </main>
  );
}
