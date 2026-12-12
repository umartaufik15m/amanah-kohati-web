import type { Metadata } from "next";
import Link from "next/link";
import Twibbon from "@/components/twibbon/Twibbon";

export const metadata: Metadata = {
  title: "Twibbon Amanah KOHATI",
  description: "Pasang fotomu di twibbon Amanah KOHATI untuk Perempuan Indonesia, lalu unduh sebagai video atau gambar.",
};

export default function Page() {
  return (
    <main className="pl twp">
      <header className="pl-head">
        <Link href="/" className="pl-brand">
          Amanah KOHATI · Untuk Perempuan Indonesia
        </Link>
      </header>
      <div className="pl-body">
        <section>
          <p className="kicker kicker--pink">Twibbon</p>
          <h1 className="pl-h1">Pasang fotomu, bagikan semangatnya</h1>
          <p className="pl-lead">Pilih foto, atur posisinya, lalu unduh sebagai video 11 detik dengan teks yang berganti-ganti, atau sebagai gambar. Cocok untuk Instagram Story dan status WhatsApp.</p>
        </section>
        <Twibbon />
      </div>
    </main>
  );
}
