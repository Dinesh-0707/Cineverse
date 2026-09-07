import Link from "next/link";

export const metadata = { title: "Privacy Policy — Cineverse" };

export default function PrivacyPage() {
  return (
    <div className="min-h-screen px-6 py-16 sm:px-12">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-xl font-bold cv-gradient-text">
          CINEVERSE
        </Link>

        <h1 className="mt-8 text-3xl font-bold">Privacy Policy</h1>
        <p className="mt-2 text-sm text-muted">Last updated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>

        <p className="mt-6 rounded-md border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-accent">
          This is a template starting point, not a substitute for legal advice. In
          particular, have a lawyer confirm compliance with COPPA (children&apos;s
          profiles), GDPR/CCPA, and any region-specific privacy law before real launch.
        </p>

        <div className="mt-8 flex flex-col gap-6 text-sm leading-relaxed text-foreground/90">
          <section>
            <h2 className="text-lg font-semibold text-foreground">1. Information We Collect</h2>
            <p className="mt-2">
              Account information (name, email, password hash), profile information
              (profile names, avatar, whether a profile is marked as a Kids profile),
              viewing activity (watch history, ratings, reviews), and Theatre ticket
              purchases. We don&apos;t collect information directly from children using a
              Kids profile — that profile is created and managed by the account holder.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">2. How We Use Information</h2>
            <p className="mt-2">
              To operate the service: authenticate you, remember your watch progress and
              list, power recommendations and the Top 10 row, process Theatre ticket
              bookings, and send account-related notifications.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">3. Cookies</h2>
            <p className="mt-2">
              We use essential, first-party cookies to keep you signed in and remember your
              active profile. We don&apos;t use third-party advertising cookies.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">4. Sharing</h2>
            <p className="mt-2">
              We don&apos;t sell personal information. Limited data is shared with service
              providers strictly to operate Cineverse (e.g. hosting, payment processing),
              bound by confidentiality obligations.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">5. Children&apos;s Privacy</h2>
            <p className="mt-2">
              Cineverse&apos;s Kids profiles are intended to be created and supervised by an
              adult account holder. We don&apos;t knowingly collect personal information
              directly from children, and Kids profiles have no access to account settings,
              payment details, search, or free-text input.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">6. Your Choices</h2>
            <p className="mt-2">
              You can update or delete profiles from your account, and request account
              deletion by contacting support. Cancelling your subscription stops future
              billing but doesn&apos;t automatically delete your account data.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">7. Data Retention &amp; Security</h2>
            <p className="mt-2">
              We retain account data while your account is active and for a reasonable
              period after, and use industry-standard measures (encrypted connections,
              hashed passwords) to protect it.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">8. Changes to This Policy</h2>
            <p className="mt-2">
              We may update this policy from time to time; material changes will be
              reflected here with an updated date.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">9. Contact</h2>
            <p className="mt-2">
              Questions about this policy or your data? Reach out via your account support
              channel.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
