import type { Metadata } from "next";
import { isAdmin } from "@/lib/auth";
import { getAspirasi } from "@/lib/aspirasi";
import AdminLogin from "@/components/admin/AdminLogin";
import AdminPanel from "@/components/admin/AdminPanel";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin — Amanah KOHATI",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  if (!(await isAdmin())) return <AdminLogin />;
  const aspirasi = await getAspirasi();
  return <AdminPanel aspirasi={aspirasi.aspirasi} galatAspirasi={aspirasi.galat} />;
}
