import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { requireAdminAllowingSetup } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminTopBar from "@/components/admin/AdminTopBar";
import "./admin.css";

const inter = Inter({
  variable: "--font-admin-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Cineverse Admin",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: LayoutProps<"/admin">) {
  const session = await requireAdminAllowingSetup();
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { email: true },
  });

  return (
    <div className={`admin-shell ${inter.variable} flex min-h-screen flex-col sm:flex-row`}>
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopBar email={user?.email ?? ""} />
        <main className="flex-1 overflow-x-auto p-6 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
