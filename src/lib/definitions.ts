import * as z from "zod";

export const SignupFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters long.").trim(),
  email: z.email("Please enter a valid email address.").trim(),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters long.")
    .trim(),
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
    }
  | undefined;

export const LoginFormSchema = z.object({
  email: z.email("Please enter a valid email address.").trim(),
  password: z.string().min(1, "Password is required.").trim(),
});

export type LoginFormState =
  | {
      errors?: {
        email?: string[];
        password?: string[];
      };
      message?: string;
    }
  | undefined;

export const ForgotPasswordFormSchema = z.object({
  email: z.email("Please enter a valid email address.").trim(),
});

export type ForgotPasswordFormState =
  | {
      errors?: { email?: string[] };
      message?: string;
      sent?: boolean;
    }
  | undefined;

export const ResetPasswordFormSchema = z.object({
  email: z.email().trim(),
  otp: z.string().length(6, "Enter the 6-digit code.").trim(),
  newPassword: z
    .string()
    .min(6, "Password must be at least 6 characters long.")
    .trim(),
});

export type ResetPasswordFormState =
  | {
      errors?: { otp?: string[]; newPassword?: string[] };
      message?: string;
      success?: boolean;
    }
  | undefined;

export const ProfileFormSchema = z.object({
  name: z.string().min(1, "Please enter a name to continue.").max(30).trim(),
  avatarColor: z.string().min(1),
  isKids: z.boolean().default(false),
});

export const TitleFormSchema = z.object({
  name: z.string().min(1, "Title name is required.").trim(),
  type: z.enum(["MOVIE", "SERIES"]),
  category: z.enum(["MOVIE", "SHORT_FILM", "CARTOON", "AI_CLIP"]).default("MOVIE"),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  releaseAt: z.coerce.date(),
  description: z.string().min(1, "Description is required.").trim(),
  releaseYear: z.coerce.number().int().min(1900).max(2100),
  maturityRating: z.string().min(1),
  durationMinutes: z.coerce.number().int().min(1),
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
  name: z.string().min(1, "Title is required.").trim(),
  releaseYear: z.coerce.number().int().min(1900).max(2100),
  durationMinutes: z.coerce.number().int().min(1, "Duration must be at least 1 minute."),
  maturityRating: z.string().min(1, "Rating is required.").trim(),
  description: z.string().min(1, "Info is required.").trim(),
  languages: z.string().trim().max(200, "Keep languages under 200 characters.").default(""),
  genreIds: z.array(z.string()).min(1, "Select at least one genre."),
});

// The Upload New screen: just the fields on the wireframe. Everything a
// title also needs (release year, type, publish state) gets a sensible
// default in createContent.
export const UploadNewFormSchema = z.object({
  category: z.enum(["MOVIE", "SHORT_FILM", "CARTOON", "AI_CLIP"]),
  name: z.string().min(1, "Title is required.").trim(),
  cast: z.string().trim().max(1000, "Keep the cast list under 1000 characters.").default(""),
  genreIds: z.array(z.string()).min(1, "Select at least one genre."),
  durationMinutes: z.coerce.number().int().min(1, "Duration must be at least 1 minute."),
  languages: z.string().trim().max(200, "Keep languages under 200 characters.").default(""),
  maturityRating: z.string().min(1, "Rating is required.").trim(),
  description: z.string().min(1, "The one-line story is required.").trim(),
});

export const GenreFormSchema = z.object({
  name: z.string().min(1, "Genre name is required.").max(30).trim(),
});

export type GenreFormState =
  | {
      errors?: { name?: string[] };
      message?: string;
    }
  | undefined;

export const ReviewFormSchema = z.object({
  rating: z.coerce.number().int().min(1, "Pick a rating.").max(5),
  comment: z.string().max(1000).trim().optional(),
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
    .min(3, "Code must be at least 3 characters.")
    .max(20)
    .trim()
    .transform((v) => v.toUpperCase()),
  discountPercent: z.coerce.number().int().min(1).max(100),
  maxRedemptions: z.coerce.number().int().min(1).optional().or(z.literal("").transform(() => undefined)),
});

export type PromoCodeFormState =
  | {
      errors?: Record<string, string[]>;
      message?: string;
    }
  | undefined;

export const ShowtimeFormSchema = z.object({
  startsAt: z.coerce.date(),
  screenName: z.string().min(1, "Screen name is required.").trim(),
  totalSeats: z.coerce.number().int().min(1).max(300),
});

export type ShowtimeFormState =
  | {
      errors?: Record<string, string[]>;
      message?: string;
    }
  | undefined;

export const CastFormSchema = z.object({
  personName: z.string().min(1, "Name is required.").trim(),
  role: z.enum(["Actor", "Director", "Writer", "Producer"]),
  characterName: z
    .string()
    .trim()
    .max(60)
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
  name: z.string().min(1, "Collection name is required.").max(60).trim(),
  description: z
    .string()
    .trim()
    .max(300)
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
  seasonNumber: z.coerce.number().int().min(1),
  episodeNumber: z.coerce.number().int().min(1),
  name: z.string().min(1, "Episode name is required.").trim(),
  durationMinutes: z.coerce.number().int().min(1),
});

export type EpisodeFormState =
  | {
      errors?: Record<string, string[]>;
      message?: string;
    }
  | undefined;
