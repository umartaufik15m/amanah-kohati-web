"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Mengirim satu catatan kunjungan per halaman yang dibuka (tanpa cookie, tanpa data pribadi). */
export default function Pelacak() {
  const path = usePathname();

  useEffect(() => {
    if (!path || path.startsWith("/admin")) return;
    let vid = "";
    let baru = false;
    try {
      vid = localStorage.getItem("ak_vid") || "";
      if (!vid) {
        vid = Math.random().toString(36).slice(2) + Date.now().toString(36);
        localStorage.setItem("ak_vid", vid);
      }
      baru = !sessionStorage.getItem("ak_sesi");
      sessionStorage.setItem("ak_sesi", "1");
    } catch {
      vid = vid || Math.random().toString(36).slice(2);
    }
    const body = JSON.stringify({ path, vid, baru, ref: baru ? document.referrer : "" });
    try {
      if (!navigator.sendBeacon?.("/api/kunjungan", new Blob([body], { type: "text/plain" }))) {
        fetch("/api/kunjungan", { method: "POST", body, keepalive: true }).catch(() => {});
      }
    } catch {
      /* abaikan */
    }
  }, [path]);

  return null;
}
