import Link from "next/link";
import { POLICIES_UPDATED, SUPPORT_EMAIL } from "@/lib/site-config";

export default function LegalPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen px-6 py-12 sm:px-12 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="inline-flex min-h-11 items-center text-xl font-bold cv-gradient-text">
          CINEVERSE
        </Link>

        <h1 className="mt-6 text-3xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-muted">Last updated: {POLICIES_UPDATED}</p>
        {intro && <p className="mt-6 text-sm leading-relaxed text-foreground/90">{intro}</p>}

        <div className="mt-8 flex flex-col gap-7 text-sm leading-relaxed text-foreground/90">
          {children}
        </div>

        <nav aria-label="Legal pages" className="mt-12 flex gap-5 border-t border-border pt-6 text-sm text-muted">
          <Link href="/terms" className="hover:text-foreground">Terms of Service</Link>
          <Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link>
          <Link href="/" className="hover:text-foreground">Home</Link>
        </nav>
      </div>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <div className="mt-2 flex flex-col gap-2">{children}</div>
    </section>
  );
}

export function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

export function ContactLine() {
  return SUPPORT_EMAIL ? (
    <a href={`mailto:${SUPPORT_EMAIL}`} className="text-foreground underline">
      {SUPPORT_EMAIL}
    </a>
  ) : (
    <span>our support team</span>
  );
}
