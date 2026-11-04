import "server-only";
import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

// Resend's shared sending address — works immediately with no domain setup,
// at the cost of looking unbranded and being rate-limited. Swap for a
// verified custom domain address once one is connected.
const FROM = "Cineverse <onboarding@resend.dev>";

export async function sendPasswordResetEmail(to: string, otp: string) {
  if (!resend) {
    console.error("RESEND_API_KEY not configured — skipping password reset email.");
    return { sent: false as const };
  }

  const { error } = await resend.emails.send({
    from: FROM,
    to,
    subject: "Your Cineverse password reset code",
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h1 style="color: #B8860B;">CINEVERSE</h1>
        <p>Use this code to reset your password. It expires in 10 minutes.</p>
        <p style="font-size: 32px; font-weight: bold; letter-spacing: 8px; margin: 24px 0;">${otp}</p>
        <p style="color: #666; font-size: 13px;">
          If you didn't request this, you can safely ignore this email.
        </p>
      </div>
    `,
  });

  if (error) {
    console.error("Failed to send password reset email:", error);
    return { sent: false as const };
  }

  return { sent: true as const };
}

export async function sendPasswordChangedEmail(to: string) {
  if (!resend) return { sent: false as const };

  const { error } = await resend.emails.send({
    from: FROM,
    to,
    subject: "Your Cineverse password was changed",
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h1 style="color: #B8860B;">CINEVERSE</h1>
        <p>Your password was just changed and you were signed out everywhere.</p>
        <p style="color: #666; font-size: 13px;">
          If this wasn't you, reset your password again straight away and contact support.
        </p>
      </div>
    `,
  });
  if (error) {
    console.error("Failed to send password changed email:", error);
    return { sent: false as const };
  }
  return { sent: true as const };
}

export async function sendAccountDeletedEmail(to: string) {
  if (!resend) return { sent: false as const };

  const { error } = await resend.emails.send({
    from: FROM,
    to,
    subject: "Your Cineverse account has been deleted",
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h1 style="color: #B8860B;">CINEVERSE</h1>
        <p>Your Cineverse account and its profiles, watch history, lists and reviews have been deleted, as you asked.</p>
        <p style="color: #666; font-size: 13px;">
          If you didn't do this, contact support straight away.
        </p>
      </div>
    `,
  });
  if (error) {
    console.error("Failed to send account deleted email:", error);
    return { sent: false as const };
  }
  return { sent: true as const };
}
