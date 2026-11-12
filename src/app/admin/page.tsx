import { redirect } from "next/navigation";
import { adminPath } from "@/lib/admin-path";
import { requireAdmin } from "@/lib/dal";

export default async function AdminHome() {
  // Layouts aren't re-run on every client navigation, so each page checks for
  // itself (against the database, not just the login cookie).
  await requireAdmin();
  redirect(await adminPath("/contents"));
}
