import type { Metadata } from "next";
import LegalPage, { Bullets, ContactLine, Section } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy — Cineverse",
  description: "What Cineverse collects, why, who we share it with, and the choices you have.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="This policy explains what personal information Cineverse collects when you use the service, why we collect it, who helps us process it, and how you can control it. It is written to be read, so we have kept it plain."
    >
      <Section title="1. What we collect">
        <p>
          <strong className="text-foreground">Account details.</strong> Your name, email address
          and a hashed (not readable) version of your password, plus your subscription status and
          plan, and any promo or referral code you used.
        </p>
        <p>
          <strong className="text-foreground">Profiles.</strong> The profile names and avatar
          colours you create, and whether a profile is a Kids profile.
        </p>
        <p>
          <strong className="text-foreground">What you do in the service.</strong> Titles you watch
          and how far you got, your My List, ratings and reviews you write, the searches you make,
          notifications we send you, and Theatre tickets, seat bookings and reactions.
        </p>
        <p>
          <strong className="text-foreground">Signing in a TV.</strong> When you pair a TV, we keep
          a one-time code and a label for the device (for example &ldquo;TV&rdquo;) for ten minutes.
        </p>
        <p>
          <strong className="text-foreground">Technical data.</strong> Your IP address is used to
          limit repeated sign-in attempts and protect against abuse; it is held only for the
          length of that limit (a few minutes) and is not stored with your account. If the service
          crashes, an error report may be sent to our error-tracking provider. We remove
          passwords, session tokens, cookies and one-time codes from these reports before they
          leave our servers.
        </p>
        <p>We do not collect your payment card details. We do not collect your precise location.</p>
      </Section>

      <Section title="2. Why we use it">
        <Bullets
          items={[
            "To provide the service you asked for: signing you in, remembering your progress and list, showing recommendations and the Top 10, and running Theatre bookings (performing our contract with you).",
            "To keep the service safe: rate limits, detecting abuse, and recording administrator actions (our legitimate interest in security).",
            "To understand which titles and genres people watch, in aggregate, so we can improve the catalogue (our legitimate interest).",
            "To send account messages, such as a password reset code or a notice that your password changed. We do not send marketing email unless you ask us to.",
          ]}
        />
        <p>We do not sell your personal information and we do not show advertising.</p>
      </Section>

      <Section title="3. Cookies and similar storage">
        <p>Cineverse uses only what it needs to work. We do not use advertising or analytics cookies.</p>
        <Bullets
          items={[
            <span key="s">
              <strong className="text-foreground">session</strong>: keeps you signed in. Secure,
              not readable by scripts, lasts up to 30 days or until you sign out.
            </span>,
            <span key="p">
              <strong className="text-foreground">profileId</strong>: remembers which profile is
              active. It is removed when you close your browser.
            </span>,
            "Your browser also stores your video player choices (audio, quality, subtitles) on your device, a flag so the intro animation plays once per visit, and a small offline page so the app can show a message when you have no connection. None of this is sent to us.",
          ]}
        />
      </Section>

      <Section title="4. Who we share it with">
        <p>These providers process data on our behalf, only to run Cineverse:</p>
        <Bullets
          items={[
            "Vercel: hosting, and storage for uploaded images and video.",
            "Neon: the database that holds your account and activity.",
            "Upstash: temporary counters used to rate-limit sign-in and similar actions.",
            "Resend: delivers emails such as your password reset code (they see your email address and the message).",
            "Sentry: receives error reports when something breaks, with sensitive fields removed.",
          ]}
        />
        <p>
          If we offer paid plans, card payments will be handled by a payment provider; we will
          update this policy and we will not store your card number. We may also disclose
          information if the law requires it or to protect people&apos;s safety.
        </p>
      </Section>

      <Section title="5. Where your data is processed">
        <p>
          Our providers may process data in countries other than your own, including the United
          States. Where required, we rely on the safeguards those providers offer, such as standard
          contractual clauses.
        </p>
      </Section>

      <Section title="6. Children">
        <p>
          An account must be held by an adult. Kids profiles are created and supervised by that
          adult and have no access to account settings, search or free-text input. We do not
          knowingly collect personal information directly from children. If you believe a child has
          given us personal information, contact us and we will delete it.
        </p>
      </Section>

      <Section title="7. How long we keep it">
        <Bullets
          items={[
            "Account, profile and activity data: while your account exists. If you delete your account (see section 8) it is removed immediately; copies in our database provider's backups are overwritten on its normal schedule.",
            "Password reset codes and TV pairing codes: they expire after ten minutes and are used once.",
            "Sign-in sessions: up to 30 days.",
            "Search terms are kept without your name or account attached, to show what is popular.",
            "Records of administrator actions: kept for security and accountability.",
          ]}
        />
      </Section>

      <Section title="8. Your choices and rights">
        <p>
          You can delete a profile yourself from Manage Profiles, cancel your subscription from your
          account page, and delete your whole account there too (Account → Delete account, which
          asks for your password). Deleting removes your account, profiles, lists, history, ratings,
          reviews, tickets and referral code straight away and signs you out everywhere. Cancelling
          a subscription on its own does not delete your data.
        </p>
        <p>
          Depending on where you live (for example under the GDPR or UK GDPR, or California law),
          you can ask us to: give you a copy of your data, correct it, delete your account and
          data, restrict or object to some uses, or give you your data in a portable format. For anything else, email{" "}
          <ContactLine /> from the address on your account and we will reply within 30 days. If you
          are unhappy with our answer, you may complain to your local data protection authority.
        </p>
      </Section>

      <Section title="9. Security">
        <p>
          We protect your data with encrypted connections (HTTPS), hashed passwords, limits on
          repeated sign-in attempts, session revocation when you change or reset your password, and
          access checks so each account can only reach its own data. No online service is perfectly
          secure; if a breach affects you, we will tell you as the law requires.
        </p>
      </Section>

      <Section title="10. Changes to this policy">
        <p>
          When we change this policy in a way that matters, we will update the date at the top and,
          for significant changes, tell you in the service or by email.
        </p>
      </Section>

      <Section title="11. Contact">
        <p>
          Privacy questions and requests: <ContactLine />.
        </p>
      </Section>
    </LegalPage>
  );
}
