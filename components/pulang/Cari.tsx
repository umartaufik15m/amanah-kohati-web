"use client";

import { useMemo, useState } from "react";

export type Opsi = { nilai: string; label: string; grup?: string; kata?: string };

/** Kotak pilihan yang bisa diketik untuk mencari (combobox sederhana). */
export default function Cari({
  opsi,
  value,
  onChange,
  placeholder,
  id,
}: {
  opsi: Opsi[];
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  id?: string;
}) {
  const [q, setQ] = useState("");
  const [buka, setBuka] = useState(false);
  const terpilih = opsi.find((o) => o.nilai === value);
  const hasil = useMemo(() => {
    const s = q.trim().toLowerCase();
    const f = s ? opsi.filter((o) => `${o.label} ${o.grup ?? ""} ${o.kata ?? ""}`.toLowerCase().includes(s)) : opsi;
    return f.slice(0, 40);
  }, [q, opsi]);

  return (
    <div className="cari">
      <input
        id={id}
        value={buka ? q : terpilih?.label ?? ""}
        placeholder={placeholder}
        onFocus={() => {
          setBuka(true);
          setQ("");
        }}
        onBlur={() => setTimeout(() => setBuka(false), 150)}
        onChange={(e) => setQ(e.target.value)}
        autoComplete="off"
      />
      {buka && (
        <ul className="cari__list" role="listbox">
          {hasil.length === 0 && <li className="cari__kosong">Tidak ditemukan</li>}
          {hasil.map((o) => (
            <li
              key={o.nilai}
              role="option"
              aria-selected={o.nilai === value}
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(o.nilai);
                setBuka(false);
              }}
            >
              <span>{o.label}</span>
              {o.grup && <small>{o.grup}</small>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
