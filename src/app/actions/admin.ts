"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { adminPath } from "@/lib/admin-path";
import { slugify } from "@/lib/utils";
import { categoryByValue } from "@/lib/content-categories";
import { logAdminAction } from "@/lib/audit";
import { ActionError, reportError, withActionResult, withErrorReporting } from "@/lib/monitoring";
import {
  backdropUrlFor,
  personPhotoUrlFor,
  posterUrlFor,
  sampleVideoFor,
  trailerVideoFor,
} from "@/lib/media";
import {
  CastFormSchema,
  CastFormState,
  CollectionFormSchema,
  CollectionFormState,
  ContentFormSchema,
  UploadNewFormSchema,
  EpisodeFormSchema,
  EpisodeFormState,
  GenreFormSchema,
  GenreFormState,
  PromoCodeFormSchema,
  PromoCodeFormState,
  ShowtimeFormSchema,
  ShowtimeFormState,
  TitleFormSchema,
  TitleFormState,
} from "@/lib/definitions";

function isUniqueConstraintError(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

// The actual file upload happens client-side against /api/admin/uploads
// (see TitleForm's UploadField) — this form only ever receives back the
// resulting URL as a plain string field. Since that field is still
// ordinary form data, a request bypassing the normal UI could put an
// arbitrary string there, so only URLs that plausibly came from our own
// upload pipeline are trusted; anything else is treated the same as a
// blank field (no change).
function isTrustedUploadUrl(value: string): boolean {
  if (value.startsWith("/uploads/")) return true; // local-disk fallback (no Blob store configured)
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}

function resolveMediaUploads(formData: FormData) {
  const uploads: {
    posterUrl?: string;
    backdropUrl?: string;
    videoUrl?: string;
    trailerUrl?: string;
  } = {};

  for (const key of ["posterUrl", "backdropUrl", "videoUrl", "trailerUrl"] as const) {
    const value = formData.get(key);
    if (typeof value === "string" && value.trim() !== "" && isTrustedUploadUrl(value)) {
      uploads[key] = value;
    }
  }

  return { uploads };
}

async function uniqueSlug(base: string) {
  const slug = slugify(base);
  const existing = await prisma.title.findUnique({ where: { slug } });
  if (!existing) return slug;
  return `${slug}-${Date.now().toString(36)}`;
}

// "English, Hindi" or one name per line -> trimmed, de-duplicated list.
function parseList(value: string) {
  const seen = new Set<string>();
  return value
    .split(/[,\n]/)
    .map((v) => v.trim())
    .filter((v) => {
      const key = v.toLowerCase();
      if (!v || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function parseGenreIds(formData: FormData) {
  return formData.getAll("genreIds").map(String);
}

function parseTitleFields(formData: FormData) {
  return {
    name: formData.get("name"),
    type: formData.get("type"),
    category: formData.get("category") ?? undefined,
    status: formData.get("status") === "on" ? "PUBLISHED" : "DRAFT",
    releaseAt: formData.get("releaseAt") || new Date(),
    description: formData.get("description"),
    releaseYear: formData.get("releaseYear"),
    maturityRating: formData.get("maturityRating"),
    durationMinutes: formData.get("durationMinutes"),
    featured: formData.get("featured") === "on",
    theatreRelease: formData.get("theatreRelease") === "on",
    genreIds: parseGenreIds(formData),
  };
}

export const createTitle = withErrorReporting(
  "admin.title.create",
  async function createTitle(
    _state: TitleFormState,
    formData: FormData
  ): Promise<TitleFormState> {
    const session = await requireAdmin();

    const validatedFields = TitleFormSchema.safeParse(parseTitleFields(formData));
    if (!validatedFields.success) {
      return { errors: validatedFields.error.flatten().fieldErrors };
    }

    const { uploads } = resolveMediaUploads(formData);

    const { genreIds, ...data } = validatedFields.data;
    const slug = await uniqueSlug(data.name);

    const title = await prisma.title.create({
      data: {
        ...data,
        slug,
        posterUrl: uploads?.posterUrl ?? posterUrlFor(slug),
        backdropUrl: uploads?.backdropUrl ?? backdropUrlFor(slug),
        videoUrl: uploads?.videoUrl ?? sampleVideoFor(slug),
        hlsManifestUrl: uploads?.videoUrl ?? sampleVideoFor(slug),
        trailerUrl: uploads?.trailerUrl ?? trailerVideoFor(slug),
        genres: { create: genreIds.map((genreId) => ({ genreId })) },
      },
    });

    await logAdminAction(session, "title.create", `Created title "${title.name}" (${data.status})`);

    revalidatePath("/browse");
    revalidatePath("/admin/titles");
    redirect(await adminPath(`/titles/${title.id}/edit`));
  }
);

export const updateTitle = withErrorReporting(
  "admin.title.update",
  async function updateTitle(
    titleId: string,
    _state: TitleFormState,
    formData: FormData
  ): Promise<TitleFormState> {
    const session = await requireAdmin();

    const validatedFields = TitleFormSchema.safeParse(parseTitleFields(formData));
    if (!validatedFields.success) {
      return { errors: validatedFields.error.flatten().fieldErrors };
    }

    const { uploads } = resolveMediaUploads(formData);

    const { genreIds, ...data } = validatedFields.data;

    await prisma.$transaction([
      prisma.titleGenre.deleteMany({ where: { titleId } }),
      prisma.title.update({
        where: { id: titleId },
        data: {
          ...data,
          ...uploads,
          // Kept in sync with videoUrl (also in ...uploads) — undefined
          // when no new file was uploaded, which leaves the field untouched.
          hlsManifestUrl: uploads?.videoUrl,
          genres: { create: genreIds.map((genreId) => ({ genreId })) },
        },
      }),
    ]);

    await logAdminAction(session, "title.update", `Updated title "${data.name}" (${data.status})`);

    revalidatePath("/browse");
    revalidatePath("/admin/titles");
    revalidatePath(`/admin/titles/${titleId}/edit`);
    return { message: "Saved." };
  }
);

export const deleteTitle = withErrorReporting(
  "admin.title.delete",
  async function deleteTitle(formData: FormData) {
    const session = await requireAdmin();
    const titleId = formData.get("titleId");
    if (typeof titleId !== "string") throw new Error("Invalid title.");

    const title = await prisma.title.delete({ where: { id: titleId } });

    await logAdminAction(session, "title.delete", `Deleted title "${title.name}"`);

    revalidatePath("/browse");
    revalidatePath("/admin/titles");
  }
);

export const addEpisode = withErrorReporting(
  "admin.episode.create",
  async function addEpisode(
    titleId: string,
    _state: EpisodeFormState,
    formData: FormData
  ): Promise<EpisodeFormState> {
    const session = await requireAdmin();

    const validatedFields = EpisodeFormSchema.safeParse({
      seasonNumber: formData.get("seasonNumber"),
      episodeNumber: formData.get("episodeNumber"),
      name: formData.get("name"),
      durationMinutes: formData.get("durationMinutes"),
    });

    if (!validatedFields.success) {
      return { errors: validatedFields.error.flatten().fieldErrors };
    }

    const title = await prisma.title.findUnique({ where: { id: titleId } });
    if (!title) return { message: "Title not found." };

    const seed = `${title.slug}-s${validatedFields.data.seasonNumber}e${validatedFields.data.episodeNumber}`;

    try {
      await prisma.episode.create({
        data: {
          titleId,
          ...validatedFields.data,
          videoUrl: sampleVideoFor(seed),
          hlsManifestUrl: sampleVideoFor(seed),
        },
      });
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return { message: "That season/episode number already exists." };
      }
      reportError(err, { flow: "admin.episode.create", titleId });
      return { message: "Something went wrong adding that episode. Please try again." };
    }

    await logAdminAction(
      session,
      "episode.create",
      `Added S${validatedFields.data.seasonNumber}E${validatedFields.data.episodeNumber} to "${title.name}"`
    );

    revalidatePath(`/admin/titles/${titleId}/edit`);
    revalidatePath("/browse");
    return { message: "Episode added." };
  }
);

export const deleteEpisode = withErrorReporting(
  "admin.episode.delete",
  async function deleteEpisode(formData: FormData) {
    const session = await requireAdmin();
    const episodeId = formData.get("episodeId");
    const titleId = formData.get("titleId");
    if (typeof episodeId !== "string" || typeof titleId !== "string") {
      throw new Error("Invalid episode.");
    }

    await prisma.episode.delete({ where: { id: episodeId } });

    await logAdminAction(session, "episode.delete", `Deleted an episode`);

    revalidatePath(`/admin/titles/${titleId}/edit`);
    revalidatePath("/browse");
  }
);

// Genre names are unique, but the database check is case-sensitive, so
// "action" would slip in next to "Action" — compare case-insensitively.
async function genreNameTaken(name: string, exceptId?: string) {
  const match = await prisma.genre.findFirst({
    where: {
      name: { equals: name, mode: "insensitive" },
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    select: { id: true },
  });
  return !!match;
}

export const createGenre = withErrorReporting(
  "admin.genre.create",
  async function createGenre(
    _state: GenreFormState,
    formData: FormData
  ): Promise<GenreFormState> {
    const session = await requireAdmin();

    const validatedFields = GenreFormSchema.safeParse({ name: formData.get("name") });
    if (!validatedFields.success) {
      return { errors: validatedFields.error.flatten().fieldErrors };
    }

    if (await genreNameTaken(validatedFields.data.name)) {
      return { message: "A genre with that name already exists." };
    }

    try {
      await prisma.genre.create({ data: validatedFields.data });
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return { message: "A genre with that name already exists." };
      }
      reportError(err, { flow: "admin.genre.create" });
      return { message: "Something went wrong adding that genre. Please try again." };
    }

    await logAdminAction(session, "genre.create", `Added genre "${validatedFields.data.name}"`);

    revalidatePath("/admin/genres");
    revalidatePath("/browse");
    return { message: "Genre added." };
  }
);

export const deleteGenre = withActionResult(
  "admin.genre.delete",
  async function deleteGenre(formData: FormData) {
    const session = await requireAdmin();
    const genreId = formData.get("genreId");
    if (typeof genreId !== "string") throw new Error("Invalid genre.");

    // Deleting would silently strip the genre from every title using it (the
    // join rows cascade), so it's only allowed once nothing uses it. The
    // Genres screen disables the button; this is the server-side guarantee.
    const inUse = await prisma.titleGenre.count({ where: { genreId } });
    if (inUse > 0) {
      throw new ActionError("That genre is still used by titles. Remove it from them first.");
    }

    const genre = await prisma.genre.delete({ where: { id: genreId } });

    await logAdminAction(session, "genre.delete", `Deleted genre "${genre.name}"`);

    revalidatePath("/admin/genres");
    revalidatePath("/browse");
  }
);

export const toggleUserRole = withActionResult(
  "admin.user.role",
  async function toggleUserRole(formData: FormData) {
    const session = await requireAdmin();
    const userId = formData.get("userId");
    if (typeof userId !== "string") throw new Error("Invalid user.");
    if (userId === session.userId) {
      throw new ActionError("You can't change your own role.");
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new ActionError("User not found.");

    const newRole = user.role === "ADMIN" ? "USER" : "ADMIN";
    // Bumping sessionVersion signs them out everywhere, so the new role
    // applies from their next sign-in and old sessions can't linger.
    await prisma.user.update({
      where: { id: userId },
      data: { role: newRole, sessionVersion: { increment: 1 } },
    });

    await logAdminAction(session, "user.role", `Changed ${user.email}'s role to ${newRole}`);

    revalidatePath("/admin/users", "layout");
  }
);

export const setUserSubscriptionStatus = withActionResult(
  "admin.user.subscription",
  async function setUserSubscriptionStatus(formData: FormData) {
    const session = await requireAdmin();
    const userId = formData.get("userId");
    const status = formData.get("status");
    if (typeof userId !== "string") throw new Error("Invalid user.");
    if (status !== "ACTIVE" && status !== "CANCELED") {
      throw new Error("Invalid status.");
    }
    if (userId === session.userId) {
      throw new ActionError("You can't change your own account status.");
    }

    const exists = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!exists) throw new ActionError("User not found.");
    const user = await prisma.user.update({
      where: { id: userId },
      data: { subscriptionStatus: status, sessionVersion: { increment: 1 } },
    });

    await logAdminAction(
      session,
      "user.subscription",
      `Set ${user.email}'s subscription to ${status}`
    );

    revalidatePath("/admin/users", "layout");
  }
);

export const forceLogoutUser = withActionResult(
  "admin.user.forceLogout",
  async function forceLogoutUser(formData: FormData) {
    const session = await requireAdmin();
    const userId = formData.get("userId");
    if (typeof userId !== "string") throw new Error("Invalid user.");

    // Bumping sessionVersion revokes every session this user currently
    // holds, anywhere — their next request with an existing cookie will be
    // treated as logged out (see verifySession in src/lib/dal.ts).
    const exists = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!exists) throw new ActionError("User not found.");
    const user = await prisma.user.update({
      where: { id: userId },
      data: { sessionVersion: { increment: 1 } },
    });

    await logAdminAction(session, "user.forceLogout", `Force-logged-out ${user.email}`);

    revalidatePath("/admin/users", "layout");
  }
);

export const createPromoCode = withErrorReporting(
  "admin.promo.create",
  async function createPromoCode(
    _state: PromoCodeFormState,
    formData: FormData
  ): Promise<PromoCodeFormState> {
    const session = await requireAdmin();

    const validatedFields = PromoCodeFormSchema.safeParse({
      code: formData.get("code"),
      discountPercent: formData.get("discountPercent"),
      maxRedemptions: formData.get("maxRedemptions"),
    });

    if (!validatedFields.success) {
      return { errors: validatedFields.error.flatten().fieldErrors };
    }

    try {
      await prisma.promoCode.create({ data: validatedFields.data });
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return { message: "A promo code with that name already exists." };
      }
      reportError(err, { flow: "admin.promo.create" });
      return { message: "Something went wrong creating that promo code. Please try again." };
    }

    await logAdminAction(
      session,
      "promo.create",
      `Created promo code ${validatedFields.data.code} (${validatedFields.data.discountPercent}% off)`
    );

    revalidatePath("/admin/promos");
    return { message: "Promo code created." };
  }
);

export const togglePromoActive = withActionResult(
  "admin.promo.toggle",
  async function togglePromoActive(formData: FormData) {
    const session = await requireAdmin();
    const promoId = formData.get("promoId");
    if (typeof promoId !== "string") throw new Error("Invalid promo code.");

    const promo = await prisma.promoCode.findUnique({ where: { id: promoId } });
    if (!promo) throw new ActionError("Promo code not found.");

    await prisma.promoCode.update({
      where: { id: promoId },
      data: { active: !promo.active },
    });

    await logAdminAction(
      session,
      "promo.toggle",
      `${promo.active ? "Deactivated" : "Activated"} promo code ${promo.code}`
    );

    revalidatePath("/admin/promos");
  }
);

export const deletePromoCode = withErrorReporting(
  "admin.promo.delete",
  async function deletePromoCode(formData: FormData) {
    const session = await requireAdmin();
    const promoId = formData.get("promoId");
    if (typeof promoId !== "string") throw new Error("Invalid promo code.");

    const promo = await prisma.promoCode.delete({ where: { id: promoId } });

    await logAdminAction(session, "promo.delete", `Deleted promo code ${promo.code}`);

    revalidatePath("/admin/promos");
  }
);

export const createShowtime = withErrorReporting(
  "admin.showtime.create",
  async function createShowtime(
    titleId: string,
    slug: string,
    _state: ShowtimeFormState,
    formData: FormData
  ): Promise<ShowtimeFormState> {
    const session = await requireAdmin();

    const validatedFields = ShowtimeFormSchema.safeParse({
      startsAt: formData.get("startsAt"),
      screenName: formData.get("screenName"),
      totalSeats: formData.get("totalSeats"),
    });

    if (!validatedFields.success) {
      return { errors: validatedFields.error.flatten().fieldErrors };
    }

    if (validatedFields.data.startsAt.getTime() <= Date.now()) {
      return { errors: { startsAt: ["Pick a time in the future."] } };
    }

    await prisma.showtime.create({
      data: { titleId, ...validatedFields.data },
    });

    await logAdminAction(
      session,
      "showtime.create",
      `Added a showtime for "${slug}" (${validatedFields.data.screenName})`
    );

    revalidatePath(`/admin/titles/${titleId}/edit`);
    revalidatePath(`/theatre/${slug}/tickets`);
    return { message: "Showtime added." };
  }
);

export const deleteShowtime = withErrorReporting(
  "admin.showtime.delete",
  async function deleteShowtime(formData: FormData) {
    const session = await requireAdmin();
    const showtimeId = formData.get("showtimeId");
    const titleId = formData.get("titleId");
    const slug = formData.get("slug");
    if (
      typeof showtimeId !== "string" ||
      typeof titleId !== "string" ||
      typeof slug !== "string"
    ) {
      throw new Error("Invalid showtime.");
    }

    await prisma.showtime.delete({ where: { id: showtimeId } });

    await logAdminAction(session, "showtime.delete", `Removed a showtime for "${slug}"`);

    revalidatePath(`/admin/titles/${titleId}/edit`);
    revalidatePath(`/theatre/${slug}/tickets`);
  }
);

export const addCastMember = withErrorReporting(
  "admin.cast.create",
  async function addCastMember(
    titleId: string,
    _state: CastFormState,
    formData: FormData
  ): Promise<CastFormState> {
    const session = await requireAdmin();

    const validatedFields = CastFormSchema.safeParse({
      personName: formData.get("personName"),
      role: formData.get("role"),
      characterName: formData.get("characterName"),
    });

    if (!validatedFields.success) {
      return { errors: validatedFields.error.flatten().fieldErrors };
    }

    const { personName, role, characterName } = validatedFields.data;

    let person = await prisma.person.findFirst({
      where: { name: { equals: personName, mode: "insensitive" } },
    });
    if (!person) {
      person = await prisma.person.create({
        data: { name: personName, photoUrl: personPhotoUrlFor(personName) },
      });
    }

    const castCount = await prisma.titleCast.count({ where: { titleId } });

    try {
      await prisma.titleCast.create({
        data: { titleId, personId: person.id, role, characterName, order: castCount },
      });
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return { message: `${personName} is already credited as ${role} on this title.` };
      }
      reportError(err, { flow: "admin.cast.create", titleId });
      return { message: "Something went wrong adding that cast member. Please try again." };
    }

    await logAdminAction(
      session,
      "cast.create",
      `Added ${personName} (${role}) to a title`
    );

    revalidatePath(`/admin/titles/${titleId}/edit`);
    return { message: "Cast member added." };
  }
);

export const deleteCastMember = withErrorReporting(
  "admin.cast.delete",
  async function deleteCastMember(formData: FormData) {
    const session = await requireAdmin();
    const titleId = formData.get("titleId");
    const personId = formData.get("personId");
    const role = formData.get("role");
    if (
      typeof titleId !== "string" ||
      typeof personId !== "string" ||
      typeof role !== "string"
    ) {
      throw new Error("Invalid cast member.");
    }

    await prisma.titleCast.delete({
      where: { titleId_personId_role: { titleId, personId, role } },
    });

    await logAdminAction(session, "cast.delete", `Removed a cast credit`);

    revalidatePath(`/admin/titles/${titleId}/edit`);
  }
);

async function uniqueCollectionSlug(base: string) {
  const slug = slugify(base);
  const existing = await prisma.collection.findUnique({ where: { slug } });
  if (!existing) return slug;
  return `${slug}-${Date.now().toString(36)}`;
}

export const createCollection = withErrorReporting(
  "admin.collection.create",
  async function createCollection(
    _state: CollectionFormState,
    formData: FormData
  ): Promise<CollectionFormState> {
    const session = await requireAdmin();

    const validatedFields = CollectionFormSchema.safeParse({
      name: formData.get("name"),
      description: formData.get("description"),
    });

    if (!validatedFields.success) {
      return { errors: validatedFields.error.flatten().fieldErrors };
    }

    const { name, description } = validatedFields.data;
    const slug = await uniqueCollectionSlug(name);
    const count = await prisma.collection.count();

    await prisma.collection.create({
      data: { name, description, slug, order: count },
    });

    await logAdminAction(session, "collection.create", `Created collection "${name}"`);

    revalidatePath("/admin/collections");
    revalidatePath("/browse");
    return { message: "Collection created." };
  }
);

export const deleteCollection = withErrorReporting(
  "admin.collection.delete",
  async function deleteCollection(formData: FormData) {
    const session = await requireAdmin();
    const collectionId = formData.get("collectionId");
    if (typeof collectionId !== "string") throw new Error("Invalid collection.");

    const collection = await prisma.collection.delete({ where: { id: collectionId } });

    await logAdminAction(session, "collection.delete", `Deleted collection "${collection.name}"`);

    revalidatePath("/admin/collections");
    revalidatePath("/browse");
  }
);

export const updateCollectionTitles = withErrorReporting(
  "admin.collection.titles",
  async function updateCollectionTitles(collectionId: string, formData: FormData) {
    const session = await requireAdmin();
    // Only real titles, each once, and a sane number: the ids come from the form.
    const requested = [...new Set(formData.getAll("titleIds").map(String))].slice(0, 200);
    const [collection, existing] = await Promise.all([
      prisma.collection.findUnique({ where: { id: collectionId }, select: { id: true } }),
      prisma.title.findMany({ where: { id: { in: requested } }, select: { id: true } }),
    ]);
    if (!collection) throw new ActionError("That collection no longer exists.");
    const known = new Set(existing.map((t) => t.id));
    const titleIds = requested.filter((id) => known.has(id));

    await prisma.$transaction([
      prisma.collectionTitle.deleteMany({ where: { collectionId } }),
      prisma.collectionTitle.createMany({
        data: titleIds.map((titleId, order) => ({ collectionId, titleId, order })),
      }),
    ]);

    await logAdminAction(
      session,
      "collection.titles",
      `Set ${titleIds.length} title(s) in a collection`
    );

    revalidatePath("/admin/collections");
    revalidatePath("/browse");
  }
);

// Saves the Content detail screen (src/components/admin/ContentEditor.tsx):
// the basics, info and genres, plus any of the three media assets that were
// newly uploaded or reset. "Delete" on an asset can't leave the field empty
// (every title needs a poster/video/trailer), so it resets to the same
// placeholder a brand-new title would get.
export const updateContent = withErrorReporting(
  "admin.content.update",
  async function updateContent(
    titleId: string,
    _state: TitleFormState,
    formData: FormData
  ): Promise<TitleFormState> {
    const session = await requireAdmin();

    const validatedFields = ContentFormSchema.safeParse({
      name: formData.get("name"),
      releaseYear: formData.get("releaseYear"),
      durationMinutes: formData.get("durationMinutes"),
      maturityRating: formData.get("maturityRating"),
      description: formData.get("description"),
      languages: formData.get("languages") ?? "",
      genreIds: parseGenreIds(formData),
    });
    if (!validatedFields.success) {
      return { errors: validatedFields.error.flatten().fieldErrors };
    }

    const existing = await prisma.title.findUnique({
      where: { id: titleId },
      select: { slug: true },
    });
    if (!existing) return { message: "That title no longer exists." };

    const { uploads } = resolveMediaUploads(formData);
    const reset = (flag: string) => formData.get(flag) === "1";
    const posterUrl =
      uploads.posterUrl ?? (reset("resetPoster") ? posterUrlFor(existing.slug) : undefined);
    const videoUrl =
      uploads.videoUrl ?? (reset("resetVideo") ? sampleVideoFor(existing.slug) : undefined);
    const trailerUrl =
      uploads.trailerUrl ?? (reset("resetTrailer") ? trailerVideoFor(existing.slug) : undefined);

    const { genreIds, languages, ...data } = validatedFields.data;

    await prisma.$transaction([
      prisma.titleGenre.deleteMany({ where: { titleId } }),
      prisma.title.update({
        where: { id: titleId },
        data: {
          ...data,
          languages: parseList(languages),
          posterUrl,
          videoUrl,
          hlsManifestUrl: videoUrl,
          trailerUrl,
          genres: { create: genreIds.map((genreId) => ({ genreId })) },
        },
      }),
    ]);

    await logAdminAction(session, "title.update", `Updated "${data.name}" from Content`);

    revalidatePath("/browse");
    revalidatePath("/admin/contents", "layout");
    return { message: "Saved." };
  }
);

// The Upload New screen (src/components/admin/UploadNewForm.tsx). Fields the
// wireframe doesn't have are defaulted: release year = this year, type =
// single video, and published straight away — "Save and upload" means it
// goes live. Cast is one name per line or comma-separated and credited as
// Actors; roles and character names are managed from the title afterwards.
export const createContent = withErrorReporting(
  "admin.content.create",
  async function createContent(
    _state: TitleFormState,
    formData: FormData
  ): Promise<TitleFormState> {
    const session = await requireAdmin();

    const validatedFields = UploadNewFormSchema.safeParse({
      category: formData.get("category") ?? undefined,
      name: formData.get("name"),
      cast: formData.get("cast") ?? "",
      genreIds: parseGenreIds(formData),
      durationMinutes: formData.get("durationMinutes"),
      languages: formData.get("languages") ?? "",
      maturityRating: formData.get("maturityRating"),
      description: formData.get("description"),
    });
    if (!validatedFields.success) {
      return { errors: validatedFields.error.flatten().fieldErrors };
    }

    const { category, cast, genreIds, languages, ...data } = validatedFields.data;
    const castNames = parseList(cast).slice(0, 30);
    if (castNames.some((n) => n.length > 80)) {
      return { errors: { cast: ["Each cast name must be under 80 characters."] } };
    }

    const { uploads } = resolveMediaUploads(formData);
    const slug = await uniqueSlug(data.name);
    const now = new Date();

    const title = await prisma.title.create({
      data: {
        ...data,
        category,
        slug,
        languages: parseList(languages),
        releaseYear: now.getFullYear(),
        releaseAt: now,
        status: "PUBLISHED",
        posterUrl: uploads.posterUrl ?? posterUrlFor(slug),
        backdropUrl: backdropUrlFor(slug),
        videoUrl: uploads.videoUrl ?? sampleVideoFor(slug),
        hlsManifestUrl: uploads.videoUrl ?? sampleVideoFor(slug),
        trailerUrl: uploads.trailerUrl ?? trailerVideoFor(slug),
        genres: { create: genreIds.map((genreId) => ({ genreId })) },
      },
    });

    try {
      for (const [order, personName] of castNames.entries()) {
        let person = await prisma.person.findFirst({
          where: { name: { equals: personName, mode: "insensitive" } },
        });
        if (!person) {
          person = await prisma.person.create({
            data: { name: personName, photoUrl: personPhotoUrlFor(personName) },
          });
        }
        await prisma.titleCast.create({
          data: { titleId: title.id, personId: person.id, role: "Actor", order },
        });
      }
    } catch (err) {
      // The title itself is saved; a cast hiccup shouldn't lose it. Cast can
      // be fixed from the detail screen's "Manage cast" link.
      reportError(err, { flow: "admin.content.create.cast", titleId: title.id });
    }

    await logAdminAction(
      session,
      "title.create",
      `Uploaded ${categoryByValue(category)?.singular ?? "title"} "${title.name}"`
    );

    revalidatePath("/browse");
    revalidatePath("/admin/contents", "layout");
    redirect(await adminPath(`/contents/${categoryByValue(category)!.slug}/${title.id}`));
  }
);

// Publish / unpublish from the Content detail screen. "Published" means
// status PUBLISHED *and* a release date that has passed (browse, search and
// direct links all check both), so publishing a title that still has a
// future release date moves that date to now — "Publish" means live now.
// Unpublishing only flips the status and leaves the release date alone.
export const setContentStatus = withActionResult(
  "admin.content.status",
  async function setContentStatus(titleId: string, formData: FormData) {
    const session = await requireAdmin();
    const next = formData.get("status") === "PUBLISHED" ? "PUBLISHED" : "DRAFT";

    const title = await prisma.title.findUnique({
      where: { id: titleId },
      select: { name: true, releaseAt: true },
    });
    if (!title) throw new ActionError("That title no longer exists.");

    const now = new Date();
    await prisma.title.update({
      where: { id: titleId },
      data: {
        status: next,
        ...(next === "PUBLISHED" && title.releaseAt > now ? { releaseAt: now } : {}),
      },
    });

    await logAdminAction(
      session,
      next === "PUBLISHED" ? "title.publish" : "title.unpublish",
      `${next === "PUBLISHED" ? "Published" : "Unpublished"} "${title.name}"`
    );

    revalidatePath("/browse");
    revalidatePath("/admin/contents", "layout");
  }
);

export const renameGenre = withErrorReporting(
  "admin.genre.rename",
  async function renameGenre(
    _state: GenreFormState,
    formData: FormData
  ): Promise<GenreFormState> {
    const session = await requireAdmin();

    const genreId = formData.get("genreId");
    if (typeof genreId !== "string") return { message: "Invalid genre." };

    const validatedFields = GenreFormSchema.safeParse({ name: formData.get("name") });
    if (!validatedFields.success) {
      return { errors: validatedFields.error.flatten().fieldErrors };
    }
    const { name } = validatedFields.data;

    const existing = await prisma.genre.findUnique({
      where: { id: genreId },
      select: { name: true },
    });
    if (!existing) return { message: "That genre no longer exists." };
    if (existing.name === name) return { message: "Genre renamed." };

    if (await genreNameTaken(name, genreId)) {
      return { message: "A genre with that name already exists." };
    }

    try {
      await prisma.genre.update({ where: { id: genreId }, data: { name } });
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return { message: "A genre with that name already exists." };
      }
      reportError(err, { flow: "admin.genre.rename" });
      return { message: "Something went wrong renaming that genre. Please try again." };
    }

    await logAdminAction(session, "genre.rename", `Renamed genre "${existing.name}" to "${name}"`);

    // Titles point at the genre by id, so every title already shows the new
    // name; just refresh the pages that display it.
    revalidatePath("/admin/genres");
    revalidatePath("/browse");
    revalidatePath("/admin/contents", "layout");
    return { message: "Genre renamed." };
  }
);

// Permanent. Viewing history, ratings, list entries and episodes go with the
// title (they cascade), so the detail screen asks twice as loudly as it does
// for Unpublish, which is the reversible way to hide something.
export const deleteContent = withActionResult(
  "admin.content.delete",
  async function deleteContent(titleId: string) {
    const session = await requireAdmin();

    const title = await prisma.title.findUnique({
      where: { id: titleId },
      select: { name: true, category: true },
    });
    if (!title) throw new ActionError("That title no longer exists.");

    await prisma.title.delete({ where: { id: titleId } });
    await logAdminAction(session, "title.delete", `Deleted "${title.name}"`);

    revalidatePath("/browse");
    revalidatePath("/admin/contents", "layout");
    redirect(`${await adminPath("/contents")}/${categoryByValue(title.category)?.slug ?? ""}`);
  }
);

// For a colleague who lost their phone AND their backup codes. They can sign
// in with just their password again and re-enrol; their sessions are ended.
export const resetUserTwoFactor = withActionResult(
  "admin.user.reset2fa",
  async function resetUserTwoFactor(formData: FormData) {
    const session = await requireAdmin();
    const userId = formData.get("userId");
    if (typeof userId !== "string") throw new Error("Invalid user.");
    if (userId === session.userId) {
      throw new ActionError("Use the Security page to change your own two-factor sign-in.");
    }

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
    if (!user) throw new ActionError("User not found.");

    await prisma.$transaction([
      prisma.twoFactorBackupCode.deleteMany({ where: { userId } }),
      prisma.user.update({
        where: { id: userId },
        data: {
          twoFactorSecret: null,
          twoFactorEnabledAt: null,
          twoFactorLastStep: null,
          sessionVersion: { increment: 1 },
        },
      }),
    ]);

    await logAdminAction(session, "2fa.reset", `Reset two-factor sign-in for ${user.email}`);
    revalidatePath("/admin/users", "layout");
  }
);
