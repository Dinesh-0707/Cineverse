import { logout } from "@/app/actions/auth";
import SubmitButton from "@/components/SubmitButton";

export default function AdminTopBar({ email }: { email: string }) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-end gap-4 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-6">
      <a
        href="/browse"
        className="text-sm text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)]"
      >
        View site
      </a>
      <span className="text-sm text-[var(--admin-text-secondary)]">{email}</span>
      <form action={logout}>
        <SubmitButton
          pendingLabel="Signing out…"
          className="rounded-[var(--admin-radius)] border border-[var(--admin-border)] px-3 py-1.5 text-sm text-[var(--admin-text)] hover:bg-[var(--admin-bg)]"
        >
          Sign out
        </SubmitButton>
      </form>
    </header>
  );
}
