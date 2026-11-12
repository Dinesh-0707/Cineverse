import Link from "next/link";
import ActivateForm from "@/components/ActivateForm";
import { blockKidsProfile } from "@/lib/kids";

export const metadata = { title: "Link your TV — Cineverse" };

export default async function ActivatePage() {
  // Linking a TV signs it into the whole account, so a Kids profile can't do it.
  await blockKidsProfile();
  return (
    <div className="relative flex min-h-screen items-center justify-center px-4">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(232,185,35,0.18),_transparent_55%)]" />
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 block text-center text-2xl font-bold cv-gradient-text">
          CINEVERSE
        </Link>
        <div className="rounded-lg border border-border bg-surface p-8">
          <ActivateForm />
        </div>
      </div>
    </div>
  );
}
