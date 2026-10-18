import { redirect } from "next/navigation";
import { adminPath } from "@/lib/admin-path";

export default async function AdminHome() {
  redirect(await adminPath("/contents"));
}
