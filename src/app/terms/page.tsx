import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { Bullets, ContactLine, Section } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Service — Cineverse",
  description: "The rules for using Cineverse: accounts, subscriptions, Theatre tickets and acceptable use.",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro="These terms are the agreement between you and Cineverse about using our streaming service. Please read them. By creating an account or using Cineverse you accept them."
    >
      <Section title="1. Who can use Cineverse">
        <p>
          The account holder must be an adult (18, or the age of majority where you live) and give
          accurate details. Children may watch only through a Kids profile that the account holder
          creates and supervises; the account holder is responsible for everything done on their
          account and its profiles.
        </p>
        <p>
          Keep your password private. Tell us straight away if you think someone else has used your
          account, and use the password reset to lock them out.
        </p>
      </Section>

      <Section title="2. Subscriptions">
        <p>
          Plans, prices and what each includes (picture quality, number of devices, audio) are shown
          on the Plans page before you choose. Choosing a plan activates your subscription. An
          annual option and promo or referral codes may reduce the price; a code applies only as
          described when you enter it and cannot be exchanged for cash.
        </p>
        <p>
          <strong className="text-foreground">Cancelling.</strong> You can cancel at any time from
          your account page. Cancelling ends your access to the service straight away, and you can
          reactivate from the same page. If you pay by card in future, we will explain at checkout
          how renewals and refunds work before you pay, and we will update these terms.
        </p>
        <p>
          Plan limits (such as the number of devices streaming at once) apply to your plan. Do not
          share your account outside your household.
        </p>
      </Section>

      <Section title="3. Cineverse Theatre">
        <Bullets
          items={[
            "Theatre titles are early-access releases. Access needs a Theatre ticket or a plan that includes Theatre.",
            "A ticket for a scheduled showtime gives you a seat for that showing. An instant ticket gives access to one title for 48 hours from purchase. The price is shown before you confirm.",
            "Tickets are for the person who bought them and for personal viewing only.",
            "Tickets are generally non-refundable once the access window has begun. If a showing is cancelled or does not work because of a fault on our side, tell us and we will put it right.",
          ]}
        />
      </Section>

      <Section title="4. Using the service">
        <p>
          Content on Cineverse is licensed to you for personal, non-commercial viewing only. You
          agree not to:
        </p>
        <Bullets
          items={[
            "copy, record, download, redistribute or publicly show content;",
            "get around access controls, plan limits, maturity ratings or Kids profile restrictions;",
            "use bots or scrapers, probe the service for weaknesses, or disrupt it for others;",
            "use someone else's account, or help others do so.",
          ]}
        />
        <p>
          Cineverse and its content belong to us or our licensors. Nothing in these terms gives you
          ownership of them.
        </p>
      </Section>

      <Section title="5. Ratings and reviews">
        <p>
          You own what you write. By posting a rating or review you let us display it in the service
          to other viewers. Keep it lawful and respectful: no hate, harassment, spam, spoilers
          presented as warnings, or personal information about others. We may remove reviews that
          break these rules.
        </p>
      </Section>

      <Section title="6. The service itself">
        <p>
          We work to keep Cineverse available and accurate, but we do not promise it will always be
          uninterrupted or error-free. The catalogue changes: titles can be added, scheduled or
          removed at any time, and availability may differ by plan.
        </p>
      </Section>

      <Section title="7. Suspension and ending your account">
        <p>
          We may suspend or close an account that breaks these terms, puts the service or other
          people at risk, or is used fraudulently. Where we reasonably can, we will tell you why.
          You can stop using Cineverse whenever you like, and you can delete your account yourself
          from your account page. What deletion removes is described in the{" "}
          <Link href="/privacy" className="text-foreground underline">
            Privacy Policy
          </Link>
          .
        </p>
      </Section>

      <Section title="8. Our responsibility">
        <p>
          The service is provided &ldquo;as is&rdquo;. We are not liable for indirect or
          consequential losses, or for loss caused by things outside our reasonable control, to the
          extent the law allows. Nothing in these terms limits liability that cannot be limited by
          law, including for death or personal injury caused by negligence, or for fraud, and it does
          not remove consumer rights you have under the law where you live.
        </p>
      </Section>

      <Section title="9. Your data">
        <p>
          How we collect and use personal information is explained in the{" "}
          <Link href="/privacy" className="text-foreground underline">
            Privacy Policy
          </Link>
          , which forms part of these terms.
        </p>
      </Section>

      <Section title="10. Changes to these terms">
        <p>
          We may update these terms. When a change matters, we will update the date above and, for
          significant changes, tell you in the service or by email. If you keep using Cineverse after
          the change takes effect, you accept the new terms; if you do not agree, you can cancel and
          stop using it.
        </p>
      </Section>

      <Section title="11. Contact">
        <p>
          Questions about these terms: <ContactLine />.
        </p>
      </Section>
    </LegalPage>
  );
}
