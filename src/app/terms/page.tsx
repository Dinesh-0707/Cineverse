import Link from "next/link";

export const metadata = { title: "Terms of Service — Cineverse" };

export default function TermsPage() {
  return (
    <div className="min-h-screen px-6 py-16 sm:px-12">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-xl font-bold cv-gradient-text">
          CINEVERSE
        </Link>

        <h1 className="mt-8 text-3xl font-bold">Terms of Service</h1>
        <p className="mt-2 text-sm text-muted">Last updated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>

        <p className="mt-6 rounded-md border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-accent">
          This is a template starting point, not a substitute for legal advice. Have a
          lawyer review and adapt it to your business before relying on it in production.
        </p>

        <div className="mt-8 flex flex-col gap-6 text-sm leading-relaxed text-foreground/90">
          <section>
            <h2 className="text-lg font-semibold text-foreground">1. Acceptance of Terms</h2>
            <p className="mt-2">
              By creating an account or using Cineverse, you agree to these Terms of Service
              and our <Link href="/privacy" className="text-accent hover:underline">Privacy Policy</Link>.
              If you don&apos;t agree, please don&apos;t use the service.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">2. Accounts &amp; Eligibility</h2>
            <p className="mt-2">
              You must provide accurate account information and are responsible for
              activity under your account. Cineverse profiles marked as a Kids profile are
              intended for use by children under the supervision of the account holder, who
              remains responsible for that profile&apos;s use.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">3. Subscriptions &amp; Billing</h2>
            <p className="mt-2">
              Paid plans renew automatically until cancelled. Pricing, available plans, and
              payment processing details will be presented at checkout. You can cancel
              anytime from your account page; access continues until the end of the current
              billing period.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">4. Content &amp; Acceptable Use</h2>
            <p className="mt-2">
              Content on Cineverse is licensed for personal, non-commercial streaming only.
              You may not copy, redistribute, or publicly perform any content, or attempt to
              circumvent access controls or maturity ratings.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">5. Cineverse Theatre Tickets</h2>
            <p className="mt-2">
              Theatre tickets grant time-limited access to a specific title as described at
              purchase. Tickets are generally non-refundable once the access window has
              begun.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">6. Termination</h2>
            <p className="mt-2">
              We may suspend or terminate accounts that violate these terms. You may stop
              using the service and cancel your subscription at any time.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">7. Disclaimers &amp; Liability</h2>
            <p className="mt-2">
              The service is provided &ldquo;as is&rdquo; without warranties of any kind. To the
              maximum extent permitted by law, Cineverse is not liable for indirect or
              consequential damages arising from use of the service.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">8. Changes to These Terms</h2>
            <p className="mt-2">
              We may update these terms from time to time. Continued use of Cineverse after
              changes take effect constitutes acceptance of the revised terms.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">9. Contact</h2>
            <p className="mt-2">
              Questions about these terms? Reach out via your account support channel.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
