import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { filterDariParams } from "@/lib/admin-saring";
import LaporanTransportasi from "@/components/admin/LaporanTransportasi";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Laporan Transportasi Kepulangan",
  robots: { index: false, follow: false },
};

export default async function LaporanPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!(await isAdmin())) redirect("/admin");
  return <LaporanTransportasi f={filterDariParams(await searchParams)} />;
}
