"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* ---------- ukuran & tata letak (satuan desain 2000 × 3556, kanvas 1080 × 1920) ---------- */
const DW = 2000;
const DH = 3556;
const CW = 1080;
const CH = 1920;
const S = CW / DW;
const HIJAU = "#4A9D48";
const FOTO = { x: 250, y: 960, w: 1500, h: 1900, r: 70 };
let kelopak: HTMLImageElement | null = null;
const DURASI = 11;

type Seg = [string, 0 | 1];
type Teks = { ukuran: number; baris: Seg[][] };
const TEKS: Teks[] = [
  { ukuran: 158, baris: [[["Melangkah", 0]], [["Bersama ", 0], ["Amanah", 1]]] },
  { ukuran: 158, baris: [[["Untuk", 0]], [["KOHATI", 1]]] },
  { ukuran: 158, baris: [[["Untuk", 0]], [["Perempuan", 1]]] },
  { ukuran: 158, baris: [[["Untuk", 0]], [["Indonesia", 1]]] },
  { ukuran: 158, baris: [[["Amanah Kohati", 1]], [["untuk ", 0], ["Perempuan", 1]], [["Indonesia", 1]]] },
  { ukuran: 128, baris: [[["Melangkah", 0]], [["dengan ", 0], ["Amanah", 1]], [["Menjemput ", 0], ["Kemenangan", 1]]] },
];
// [mulai, mulai-keluar]; null = bertahan sampai akhir
const JADWAL: [number, number | null][] = [[0.3, 1.6], [2.0, 3.1], [3.5, 4.6], [5.0, 6.1], [6.5, 8.0], [8.4, null]];

const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 4);
function keadaan(i: number, t: number) {
  const [s, o] = JADWAL[i];
  let alpha = 0;
  let dy = 40;
  if (t >= s) {
    alpha = easeOut((t - s) / 0.5);
    dy = 40 * (1 - easeOut((t - s) / 0.6));
  }
  if (o !== null && t >= o) {
    const k = Math.min((t - o) / 0.4, 1);
    alpha = 1 - k;
    dy = -30 * k;
  }
  return { alpha, dy };
}

function kotakBulat(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

type Pandang = { zoom: number; ox: number; oy: number };

function ukuranFoto(img: ImageBitmap | HTMLImageElement, zoom: number) {
  const base = Math.max(FOTO.w / img.width, FOTO.h / img.height);
  return { sw: img.width * base * zoom, sh: img.height * base * zoom };
}
function jepit(img: ImageBitmap | HTMLImageElement, p: Pandang): Pandang {
  const { sw, sh } = ukuranFoto(img, p.zoom);
  const mx = Math.max(0, (sw - FOTO.w) / 2);
  const my = Math.max(0, (sh - FOTO.h) / 2);
  return { zoom: p.zoom, ox: Math.min(mx, Math.max(-mx, p.ox)), oy: Math.min(my, Math.max(-my, p.oy)) };
}

function bungaPutar(c: CanvasRenderingContext2D, x: number, y: number, u: number, r: number, o: number) {
  if (!kelopak || !kelopak.complete || !kelopak.naturalWidth) return;
  c.save();
  c.globalAlpha = o;
  c.translate(x, y);
  c.rotate(r);
  c.drawImage(kelopak, -u / 2, -u / 2, u, u);
  c.restore();
}

function gambar(c: CanvasRenderingContext2D, t: number, img: ImageBitmap | HTMLImageElement | null, p: Pandang, logo: HTMLImageElement | null, final = false) {
  c.save();
  c.setTransform(S, 0, 0, S, 0, 0);
  c.clearRect(0, 0, DW, DH);
  // latar
  c.fillStyle = "#fff";
  c.fillRect(0, 0, DW, DH);
  let g = c.createLinearGradient(0, 0, 0, 1000);
  g.addColorStop(0, "rgba(160,192,62,0.38)");
  g.addColorStop(1, "rgba(160,192,62,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, DW, 1000);
  g = c.createLinearGradient(0, 3000, 0, DH);
  g.addColorStop(0, "rgba(240,194,210,0)");
  g.addColorStop(1, "rgba(240,194,210,0.55)");
  c.fillStyle = g;
  c.fillRect(0, 3000, DW, DH - 3000);

  // bunga berputar belakang (pojok kanan bawah)
  bungaPutar(c, FOTO.x + FOTO.w - 20, FOTO.y + FOTO.h - 40, 700, (t / DURASI) * Math.PI * 2, 0.92);

  // bunga berputar belakang (sisi kiri)
  bungaPutar(c, FOTO.x + 10, FOTO.y + FOTO.h * 0.6, 560, -(t / DURASI) * Math.PI * 2, 0.92);

  // foto
  c.save();
  kotakBulat(c, FOTO.x, FOTO.y, FOTO.w, FOTO.h, FOTO.r);
  c.clip();
  if (img) {
    const { sw, sh } = ukuranFoto(img, p.zoom);
    const q = jepit(img, p);
    c.drawImage(img, FOTO.x + FOTO.w / 2 - sw / 2 + q.ox, FOTO.y + FOTO.h / 2 - sh / 2 + q.oy, sw, sh);
  } else {
    c.fillStyle = "#EAF3E1";
    c.fillRect(FOTO.x, FOTO.y, FOTO.w, FOTO.h);
    c.fillStyle = "#B7D3A4";
    c.beginPath();
    c.arc(1000, 1500, 240, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(1000, 2260, 480, 400, 0, Math.PI, 0);
    c.fill();
    c.fillStyle = HIJAU;
    c.font = '700 84px "Mona Sans", system-ui, sans-serif';
    c.textAlign = "center";
    c.fillText("Pilih fotomu", 1000, 2720);
    c.textAlign = "left";
  }
  const f = c.createLinearGradient(0, FOTO.y, 0, FOTO.y + 220);
  f.addColorStop(0, "rgba(255,255,255,0.9)");
  f.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = f;
  c.fillRect(FOTO.x, FOTO.y, FOTO.w, 220);
  c.restore();
  c.lineWidth = 10;
  c.strokeStyle = "rgba(74,157,72,0.9)";
  kotakBulat(c, FOTO.x, FOTO.y, FOTO.w, FOTO.h, FOTO.r);
  c.stroke();

  // bunga berputar depan (pojok kanan atas)
  bungaPutar(c, FOTO.x + FOTO.w - 30, FOTO.y + 10, 360, -(t / DURASI) * Math.PI * 2, 0.92);

  // logo atas
  if (logo && logo.complete && logo.naturalWidth) {
    c.drawImage(logo, 55, 15, 240, 245, 60, 40, 200, 204); // HMI + KOHATI
    c.drawImage(logo, 365, 25, 220, 215, 1745, 45, 190, 186); // bunga Amanah
  }
  c.fillStyle = HIJAU;
  c.font = '700 54px "Mona Sans", system-ui, sans-serif';
  c.textAlign = "right";
  c.fillText("AMANAH", 1715, 110);
  c.fillText("KOHATI", 1715, 172);
  c.textAlign = "left";

  // judul
  for (let i = 0; i < TEKS.length; i++) {
    const k = final ? (i === TEKS.length - 1 ? { alpha: 1, dy: 0 } : { alpha: 0, dy: 0 }) : keadaan(i, t);
    if (k.alpha <= 0.002) continue;
    const { ukuran, baris } = TEKS[i];
    const lh = ukuran * 0.94;
    c.globalAlpha = k.alpha;
    c.fillStyle = HIJAU;
    baris.forEach((segs, bi) => {
      let x = 186;
      const y = 419 + k.dy + bi * lh + lh * 0.8;
      for (const [txt, bold] of segs) {
        c.font = `${bold ? 700 : 400} ${ukuran}px "Mona Sans", system-ui, sans-serif`;
        c.fillText(txt, x, y);
        x += c.measureText(txt).width;
      }
    });
    c.globalAlpha = 1;
  }

  // nama kandidat
  c.textAlign = "center";
  c.fillStyle = "#1D2B22";
  c.font = '700 84px "Mona Sans", system-ui, sans-serif';
  c.fillText("Dini Asmiatul Amanah, M.Pd", 1000, 3070);
  c.fillStyle = HIJAU;
  c.font = '600 54px "Mona Sans", system-ui, sans-serif';
  c.fillText("Calon Ketua Umum KOHATI PB HMI 2027–2029", 1000, 3150);
  c.textAlign = "left";

  // pita bawah
  c.fillStyle = HIJAU;
  c.fillRect(-10, 3197, DW + 20, 110);
  c.fillStyle = "#fff";
  c.font = '700 58px "Mona Sans", system-ui, sans-serif';
  c.textAlign = "center";
  c.fillText("AMANAH KOHATI UNTUK PEREMPUAN INDONESIA", 1000, 3273);
  // pil situs
  c.shadowColor = "rgba(0,0,0,0.12)";
  c.shadowBlur = 30;
  c.shadowOffsetY = 8;
  c.fillStyle = "#fff";
  kotakBulat(c, 540, 3370, 920, 96, 48);
  c.fill();
  c.shadowColor = "transparent";
  c.fillStyle = HIJAU;
  c.font = '700 54px "Mona Sans", system-ui, sans-serif';
  c.fillText("www.amanahkohati.com", 1000, 3438);
  c.textAlign = "left";
  c.restore();
}

export default function Twibbon() {
  const kanvas = useRef<HTMLCanvasElement>(null);
  const logo = useRef<HTMLImageElement | null>(null);
  const foto = useRef<ImageBitmap | HTMLImageElement | null>(null);
  const [ada, setAda] = useState(false);
  const [pandang, setPandang] = useState<Pandang>({ zoom: 1, ox: 0, oy: 0 });
  const pandangRef = useRef(pandang);
  pandangRef.current = pandang;
  const merekam = useRef(false);
  const [status, setStatus] = useState("");
  const [galat, setGalat] = useState("");
  const [hasil, setHasil] = useState<{ url: string; nama: string; blob: Blob } | null>(null);
  const tahan = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const bekuT = useRef<number | null>(null);

  useEffect(() => {
    const im = new Image();
    im.src = "/images/logo-header.png";
    logo.current = im;
    const kp = new Image();
    kp.src = "/images/hiasan-kelopak.png";
    kelopak = kp;
    const q = new URLSearchParams(window.location.search).get("t");
    if (q !== null && !Number.isNaN(Number(q))) bekuT.current = Number(q);
    let raf = 0;
    const mulai = performance.now();
    let siap = false;
    Promise.all([document.fonts.load('400 158px "Mona Sans"'), document.fonts.load('700 158px "Mona Sans"')]).finally(() => (siap = true));
    const loop = (now: number) => {
      const c = kanvas.current?.getContext("2d");
      if (c && !merekam.current && siap) {
        const t = bekuT.current ?? ((now - mulai) / 1000) % (DURASI + 1.2);
        gambar(c, Math.min(t, DURASI + 5), foto.current, pandangRef.current, logo.current);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  async function pilih(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setGalat("");
    setHasil(null);
    try {
      if (!f.type.startsWith("image/")) throw new Error("Pilih berkas gambar (JPG atau PNG).");
      let bmp: ImageBitmap | HTMLImageElement;
      try {
        bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
      } catch {
        bmp = await new Promise<HTMLImageElement>((ok, no) => {
          const im = new Image();
          im.onload = () => ok(im);
          im.onerror = () => no(new Error("Foto tidak bisa dibuka."));
          im.src = URL.createObjectURL(f);
        });
      }
      foto.current = bmp;
      setPandang({ zoom: 1, ox: 0, oy: 0 });
      setAda(true);
    } catch (err) {
      setGalat((err as Error).message);
    }
  }

  const geser = useCallback((e: React.PointerEvent<HTMLCanvasElement>, tipe: "turun" | "gerak" | "naik") => {
    if (!foto.current) return;
    const el = kanvas.current!;
    if (tipe === "turun") {
      el.setPointerCapture(e.pointerId);
      tahan.current = { x: e.clientX, y: e.clientY, ox: pandangRef.current.ox, oy: pandangRef.current.oy };
    } else if (tipe === "gerak" && tahan.current) {
      const rasio = DW / el.getBoundingClientRect().width;
      const baru = jepit(foto.current, { ...pandangRef.current, ox: tahan.current.ox + (e.clientX - tahan.current.x) * rasio, oy: tahan.current.oy + (e.clientY - tahan.current.y) * rasio });
      setPandang(baru);
    } else if (tipe === "naik") tahan.current = null;
  }, []);

  function ubahZoom(z: number) {
    if (!foto.current) return;
    setPandang((p) => jepit(foto.current!, { ...p, zoom: z }));
  }

  function unduhPng() {
    const c = document.createElement("canvas");
    c.width = CW;
    c.height = CH;
    gambar(c.getContext("2d")!, DURASI, foto.current, pandangRef.current, logo.current, true);
    c.toBlob((b) => {
      if (!b) return;
      const u = URL.createObjectURL(b);
      const a = document.createElement("a");
      a.href = u;
      a.download = "twibbon-amanah-kohati.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
    }, "image/png");
  }

  async function buatVideo() {
    const el = kanvas.current;
    if (!el || !foto.current || merekam.current) return;
    setGalat("");
    setHasil(null);
    if (typeof MediaRecorder === "undefined") return setGalat("Browser ini belum bisa membuat video. Coba Chrome atau Safari versi terbaru, atau unduh gambarnya saja.");
    const tipe = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m));
    if (!tipe) return setGalat("Browser ini belum bisa membuat video. Unduh gambarnya saja.");
    merekam.current = true;
    const c = el.getContext("2d")!;
    const stream = el.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: tipe, videoBitsPerSecond: 6_000_000 });
    const potongan: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && potongan.push(e.data);
    const selesai = new Promise<void>((ok) => (rec.onstop = () => ok()));
    rec.start(250);
    const awal = performance.now();
    await new Promise<void>((ok) => {
      const tik = (now: number) => {
        const t = (now - awal) / 1000;
        gambar(c, Math.min(t, DURASI), foto.current, pandangRef.current, logo.current);
        setStatus(`Membuat video… ${Math.min(Math.floor(t), DURASI)}/${DURASI} detik`);
        if (t < DURASI + 0.6) requestAnimationFrame(tik);
        else ok();
      };
      requestAnimationFrame(tik);
    });
    rec.stop();
    await selesai;
    merekam.current = false;
    setStatus("");
    const blob = new Blob(potongan, { type: tipe.split(";")[0] });
    const ext = tipe.startsWith("video/mp4") ? "mp4" : "webm";
    setHasil({ url: URL.createObjectURL(blob), nama: `twibbon-amanah-kohati.${ext}`, blob });
  }

  async function bagikan() {
    if (!hasil) return;
    const berkas = new File([hasil.blob], hasil.nama, { type: hasil.blob.type });
    try {
      await navigator.share({ files: [berkas], title: "Twibbon Amanah KOHATI" });
    } catch {}
  }
  const bisaBagikan = typeof navigator !== "undefined" && !!navigator.canShare && hasil && navigator.canShare({ files: [new File([hasil.blob], hasil.nama, { type: hasil.blob.type })] });

  return (
    <div className="tw">
      <div className="tw__stage">
        <canvas ref={kanvas} width={CW} height={CH} className="tw__canvas" onPointerDown={(e) => geser(e, "turun")} onPointerMove={(e) => geser(e, "gerak")} onPointerUp={(e) => geser(e, "naik")} onPointerCancel={(e) => geser(e, "naik")} />
      </div>
      <div className="tw__panel">
        <label className="btn tw__pilih">
          {ada ? "Ganti foto" : "Pilih foto"}
          <input type="file" accept="image/*" onChange={pilih} hidden />
        </label>
        {ada && (
          <>
            <label className="tw__zoom">
              Perbesar / perkecil
              <input type="range" min={1} max={3} step={0.01} value={pandang.zoom} onChange={(e) => ubahZoom(Number(e.target.value))} disabled={!!status} />
            </label>
            <p className="pl-note">Geser fotonya di layar untuk mengatur posisi wajah.</p>
            <button className="btn" onClick={buatVideo} disabled={!!status}>
              {status || "Buat video (11 detik)"}
            </button>
            <button className="btn btn--ghost-pink" onClick={unduhPng} disabled={!!status}>
              Unduh gambar (PNG)
            </button>
          </>
        )}
        {galat && <p className="aspirasi__err">{galat}</p>}
        {hasil && (
          <div className="tw__hasil">
            <video src={hasil.url} controls playsInline muted loop autoPlay />
            <a className="btn" href={hasil.url} download={hasil.nama}>
              Unduh video ({hasil.nama.endsWith("mp4") ? "MP4" : "WebM"})
            </a>
            {bisaBagikan && (
              <button className="btn btn--ghost-pink" onClick={bagikan}>
                Bagikan
              </button>
            )}
            {hasil.nama.endsWith("webm") && <p className="pl-note">Browser kamu menghasilkan format WebM. Kalau tidak bisa diunggah ke Instagram atau WhatsApp, buat ulang lewat Chrome terbaru atau Safari di HP.</p>}
          </div>
        )}
        <p className="pl-note">Fotomu diproses di perangkatmu dan tidak diunggah ke server.</p>
      </div>
    </div>
  );
}
