import { test, expect } from "@playwright/test";
import {
  GenreFormSchema,
  LoginFormSchema,
  PromoCodeFormSchema,
  ResetPasswordFormSchema,
  ShowtimeFormSchema,
  SignupFormSchema,
  TitleFormSchema,
  UploadNewFormSchema,
} from "../src/lib/definitions";

const firstError = (r: { success: boolean; error?: { issues: { message: string }[] } }) =>
  r.success ? null : r.error!.issues[0].message;

test.describe("form validation rules", () => {
  test("a field of only spaces counts as empty", () => {
    expect(firstError(GenreFormSchema.safeParse({ name: "    " }))).toBe("Genre name is required.");
    const upload = UploadNewFormSchema.safeParse({
      category: "MOVIE",
      name: "   ",
      genreIds: ["g"],
      durationMinutes: "90",
      maturityRating: "U",
      description: "ok",
    });
    expect(firstError(upload)).toBe("Title is required.");
  });

  test("emails are trimmed and lower-cased, and bad ones are rejected", () => {
    const ok = LoginFormSchema.safeParse({ email: "  Foo@Example.COM ", password: "x" });
    expect(ok.success && ok.data.email).toBe("foo@example.com");
    expect(firstError(LoginFormSchema.safeParse({ email: "not-an-email", password: "x" }))).toBe(
      "Please enter a valid email address."
    );
  });

  test("passwords: 8 to 72 characters", () => {
    const base = { name: "Asha", email: "a@b.co", agreeToTerms: "on" };
    expect(firstError(SignupFormSchema.safeParse({ ...base, password: "short" }))).toBe(
      "Password must be at least 8 characters long."
    );
    expect(firstError(SignupFormSchema.safeParse({ ...base, password: "x".repeat(73) }))).toBe(
      "Password must be 72 characters or fewer."
    );
    expect(SignupFormSchema.safeParse({ ...base, password: "longenough1" }).success).toBe(true);
  });

  test("reset code must be exactly six digits", () => {
    const base = { email: "a@b.co", newPassword: "longenough1" };
    expect(ResetPasswordFormSchema.safeParse({ ...base, otp: "123456" }).success).toBe(true);
    expect(firstError(ResetPasswordFormSchema.safeParse({ ...base, otp: "12345a" }))).toBe(
      "Enter the 6-digit code."
    );
    expect(ResetPasswordFormSchema.safeParse({ ...base, otp: "1234567" }).success).toBe(false);
  });

  test("numbers have sensible limits and readable messages", () => {
    const title = (over: Record<string, unknown>) =>
      TitleFormSchema.safeParse({
        name: "T",
        type: "MOVIE",
        releaseAt: "2026-01-01",
        description: "d",
        releaseYear: "2024",
        maturityRating: "U",
        durationMinutes: "90",
        genreIds: ["g"],
        ...over,
      });
    expect(title({}).success).toBe(true);
    expect(firstError(title({ durationMinutes: "999999999999" }))).toBe(
      "Duration can be at most 1440 minutes (24 hours)."
    );
    expect(firstError(title({ durationMinutes: "abc" }))).toBe("Enter the duration in minutes.");
    expect(firstError(title({ releaseYear: "1800" }))).toBe("Year must be 1900 or later.");
  });

  test("promo codes: safe characters only, discount 1-100", () => {
    const promo = (over: Record<string, unknown>) =>
      PromoCodeFormSchema.safeParse({ code: "SAVE20", discountPercent: "20", maxRedemptions: "", ...over });
    const ok = promo({ code: "save-20" });
    expect(ok.success && ok.data.code).toBe("SAVE-20");
    expect(firstError(promo({ code: "has space" }))).toBe("Use letters, numbers, - or _ only (no spaces).");
    expect(firstError(promo({ discountPercent: "150" }))).toBe("Discount can't be more than 100%.");
    expect(firstError(promo({ discountPercent: "x" }))).toBe("Enter a whole number.");
  });

  test("showtimes need a real date and a seat count in range", () => {
    expect(firstError(ShowtimeFormSchema.safeParse({ startsAt: "", screenName: "S1", totalSeats: "40" }))).toBe(
      "Pick a date and time."
    );
    expect(firstError(ShowtimeFormSchema.safeParse({ startsAt: "2030-01-01T10:00", screenName: "S1", totalSeats: "999" }))).toBe(
      "At most 300 seats."
    );
  });
});
