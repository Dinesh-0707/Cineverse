import * as z from "zod";
import { AVATAR_COLORS } from "@/lib/media";

// Every text field trims BEFORE checking its length — the other order lets a
// field of only spaces pass "required" and then save as an empty string.
const text = (required: string, max: number, tooLong?: string) =>
  z.string().trim().min(1, required).max(max, tooLong ?? `Keep this under ${max} characters.`);

// Emails are case-insensitive in practice, so store and compare them in
// lower case; otherwise Foo@x.com and foo@x.com become two accounts.
const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "That email address is too long.")
  .pipe(z.email("Please enter a valid email address."));

const whole = (message: string) => z.coerce.number({ error: message }).int(message);

export const SignupFormSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters long.").max(60, "Keep your name under 60 characters."),
  email,
  password: z
    .string()
    .trim()
    .min(8, "Password must be at least 8 characters long.")
    .max(72, "Password must be 72 characters or fewer."),
  agreeToTerms: z
    .string()
    .optional()
    .refine((v) => v === "on", {
      message: "You must agree to the Terms of Service and Privacy Policy.",
    }),
});

export type SignupFormState =
  | {
      errors?: {
        name?: string[];
        email?: string[];
        password?: string[];
        agreeToTerms?: string[];
      };
      message?: string;
      challenge?: boolean;
    }
  | undefined;

export const LoginFormSchema = z.object({
  email,
  password: z.string().trim().min(1, "Password is required.").max(72, "Invalid email or password."),
});

export type LoginFormState =
  | {
      errors?: {
        email?: string[];
        password?: string[];
      };
      message?: string;
      challenge?: boolean;
    }
  | undefined;

export const ForgotPasswordFormSchema = z.object({
  email,
});

export type ForgotPasswordFormState =
  | {
      errors?: { email?: string[] };
      message?: string;
      sent?: boolean;
      challenge?: boolean;
    }
  | undefined;

export const ResetPasswordFormSchema = z.object({
  email,
  otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code."),
  newPassword: z
    .string()
    .trim()
    .min(8, "Password must be at least 8 characters long.")
    .max(72, "Password must be 72 characters or fewer."),
});

export type ResetPasswordFormState =
  | {
      errors?: { otp?: string[]; newPassword?: string[] };
      message?: string;
      success?: boolean;
    }
  | undefined;

export const ProfileFormSchema = z.object({
  name: text("Please enter a name to continue.", 30, "Keep profile names under 30 characters."),
  // Only the colours the picker offers: this value ends up in a style attribute.
  avatarColor: z.string().refine((c) => (AVATAR_COLORS as readonly string[]).includes(c), "Pick one of the colours."),
  isKids: z.boolean().default(false),
});

export const TitleFormSchema = z.object({
  name: text("Title name is required.", 200),
  type: z.enum(["MOVIE", "SERIES"]),
  category: z.enum(["MOVIE", "SHORT_FILM", "CARTOON", "AI_CLIP"]).default("MOVIE"),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  releaseAt: z.coerce.date(),
  description: text("Description is required.", 2000),
  releaseYear: whole("Enter a year.").min(1900, "Year must be 1900 or later.").max(2100, "Year must be 2100 or earlier."),
  maturityRating: text("Rating is required.", 10, "Rating is too long (e.g. PG-13)."),
  durationMinutes: whole("Enter the duration in minutes.").min(1, "Duration must be at least 1 minute.").max(1440, "Duration can be at most 1440 minutes (24 hours)."),
  featured: z.coerce.boolean().default(false),
  theatreRelease: z.coerce.boolean().default(false),
  genreIds: z.array(z.string()).min(1, "Select at least one genre."),
});

export type TitleFormState =
  | {
      errors?: Record<string, string[]>;
      message?: string;
    }
  | undefined;

// The Content detail screen edits only these fields (plus its three media
// assets), so it has its own schema instead of reusing the full title form's.
export const ContentFormSchema = z.object({
  name: text("Title is required.", 200),
  releaseYear: whole("Enter a year.").min(1900, "Year must be 1900 or later.").max(2100, "Year must be 2100 or earlier."),
  durationMinutes: whole("Enter the duration in minutes.").min(1, "Duration must be at least 1 minute.").max(1440, "Duration can be at most 1440 minutes (24 hours)."),
  maturityRating: text("Rating is required.", 10, "Rating is too long (e.g. PG-13)."),
  description: text("Info is required.", 2000),
  languages: z.string().trim().max(200, "Keep languages under 200 characters.").default(""),
  genreIds: z.array(z.string()).min(1, "Select at least one genre."),
});

// The Upload New screen: just the fields on the wireframe. Everything a
// title also needs (release year, type, publish state) gets a sensible
// default in createContent.
export const UploadNewFormSchema = z.object({
  category: z.enum(["MOVIE", "SHORT_FILM", "CARTOON", "AI_CLIP"]),
  name: text("Title is required.", 200),
  cast: z.string().trim().max(1000, "Keep the cast list under 1000 characters.").default(""),
  genreIds: z.array(z.string()).min(1, "Select at least one genre."),
  durationMinutes: whole("Enter the duration in minutes.").min(1, "Duration must be at least 1 minute.").max(1440, "Duration can be at most 1440 minutes (24 hours)."),
  languages: z.string().trim().max(200, "Keep languages under 200 characters.").default(""),
  maturityRating: text("Rating is required.", 10, "Rating is too long (e.g. PG-13)."),
  description: text("The one-line story is required.", 2000),
});

export const GenreFormSchema = z.object({
  name: text("Genre name is required.", 30, "Keep genre names under 30 characters."),
});

export type GenreFormState =
  | {
      errors?: { name?: string[] };
      message?: string;
    }
  | undefined;

export const ReviewFormSchema = z.object({
  rating: whole("Pick a rating.").min(1, "Pick a rating.").max(5, "Pick a rating from 1 to 5."),
  comment: z.string().trim().max(1000, "Keep your comment under 1000 characters.").optional(),
});

export type ReviewFormState =
  | {
      errors?: { rating?: string[]; comment?: string[] };
      message?: string;
    }
  | undefined;

export const PromoCodeFormSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "Code must be at least 3 characters.")
    .max(20, "Code can be at most 20 characters.")
    .regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, - or _ only (no spaces).")
    .transform((v) => v.toUpperCase()),
  discountPercent: whole("Enter a whole number.").min(1, "Discount must be at least 1%.").max(100, "Discount can't be more than 100%."),
  maxRedemptions: whole("Enter a whole number.")
    .min(1, "Limit must be at least 1.")
    .max(1_000_000, "Limit is too large.")
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export type PromoCodeFormState =
  | {
      errors?: Record<string, string[]>;
      message?: string;
    }
  | undefined;

export const ShowtimeFormSchema = z.object({
  startsAt: z.coerce.date({ error: "Pick a date and time." }),
  screenName: text("Screen name is required.", 40),
  totalSeats: whole("Enter the number of seats.").min(1, "Need at least 1 seat.").max(300, "At most 300 seats."),
});

export type ShowtimeFormState =
  | {
      errors?: Record<string, string[]>;
      message?: string;
    }
  | undefined;

export const CastFormSchema = z.object({
  personName: text("Name is required.", 100),
  role: z.enum(["Actor", "Director", "Writer", "Producer"]),
  characterName: z
    .string()
    .trim()
    .max(60, "Keep character names under 60 characters.")
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export type CastFormState =
  | {
      errors?: Record<string, string[]>;
      message?: string;
    }
  | undefined;

export const CollectionFormSchema = z.object({
  name: text("Collection name is required.", 60, "Keep collection names under 60 characters."),
  description: z
    .string()
    .trim()
    .max(300, "Keep the description under 300 characters.")
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export type CollectionFormState =
  | {
      errors?: Record<string, string[]>;
      message?: string;
    }
  | undefined;

export const EpisodeFormSchema = z.object({
  seasonNumber: whole("Enter a season number.").min(1, "Season must be at least 1.").max(100, "Season can be at most 100."),
  episodeNumber: whole("Enter an episode number.").min(1, "Episode must be at least 1.").max(10000, "Episode number is too large."),
  name: text("Episode name is required.", 200),
  durationMinutes: whole("Enter the duration in minutes.").min(1, "Duration must be at least 1 minute.").max(1440, "Duration can be at most 1440 minutes (24 hours)."),
});

export type EpisodeFormState =
  | {
      errors?: Record<string, string[]>;
      message?: string;
    }
  | undefined;

export const DeleteAccountFormSchema = z.object({
  password: z.string().min(1, "Enter your password to confirm.").max(72, "That password is incorrect."),
});

export type DeleteAccountFormState =
  | {
      errors?: { password?: string[] };
      message?: string;
    }
  | undefined;

export type TwoFactorLoginState = { message?: string } | undefined;

export const TwoFactorCodeSchema = z.object({
  code: z.string().trim().min(1, "Enter the code from your authenticator app.").max(20, "That code is too long."),
});

export type TwoFactorSetupState =
  | {
      step?: "scan" | "done";
      secret?: string;
      qr?: string;
      backupCodes?: string[];
      errors?: { code?: string[]; password?: string[] };
      message?: string;
    }
  | undefined;
