"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { adminPath } from "@/lib/admin-path";
import { slugify } from "@/lib/utils";
import { logAdminAction } from "@/lib/audit";
import { reportError, withErrorReporting } from "@/lib/monitoring";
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

function parseGenreIds(formData: FormData) {
  return formData.getAll("genreIds").map(String);
}

function parseTitleFields(formData: FormData) {
  return {
    name: formData.get("name"),
    type: formData.get("type"),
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

export const deleteGenre = withErrorReporting(
  "admin.genre.delete",
  async function deleteGenre(formData: FormData) {
    const session = await requireAdmin();
    const genreId = formData.get("genreId");
    if (typeof genreId !== "string") throw new Error("Invalid genre.");

    const genre = await prisma.genre.delete({ where: { id: genreId } });

    await logAdminAction(session, "genre.delete", `Deleted genre "${genre.name}"`);

    revalidatePath("/admin/genres");
    revalidatePath("/browse");
  }
);

export const toggleUserRole = withErrorReporting(
  "admin.user.role",
  async function toggleUserRole(formData: FormData) {
    const session = await requireAdmin();
    const userId = formData.get("userId");
    if (typeof userId !== "string") throw new Error("Invalid user.");
    if (userId === session.userId) {
      throw new Error("You can't change your own role.");
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("User not found.");

    const newRole = user.role === "ADMIN" ? "USER" : "ADMIN";
    await prisma.user.update({
      where: { id: userId },
      data: { role: newRole },
    });

    await logAdminAction(session, "user.role", `Changed ${user.email}'s role to ${newRole}`);

    revalidatePath("/admin/users");
  }
);

export const setUserSubscriptionStatus = withErrorReporting(
  "admin.user.subscription",
  async function setUserSubscriptionStatus(formData: FormData) {
    const session = await requireAdmin();
    const userId = formData.get("userId");
    const status = formData.get("status");
    if (typeof userId !== "string") throw new Error("Invalid user.");
    if (status !== "ACTIVE" && status !== "CANCELED") {
      throw new Error("Invalid status.");
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: { subscriptionStatus: status },
    });

    await logAdminAction(
      session,
      "user.subscription",
      `Set ${user.email}'s subscription to ${status}`
    );

    revalidatePath("/admin/users");
  }
);

export const forceLogoutUser = withErrorReporting(
  "admin.user.forceLogout",
  async function forceLogoutUser(formData: FormData) {
    const session = await requireAdmin();
    const userId = formData.get("userId");
    if (typeof userId !== "string") throw new Error("Invalid user.");

    // Bumping sessionVersion revokes every session this user currently
    // holds, anywhere — their next request with an existing cookie will be
    // treated as logged out (see verifySession in src/lib/dal.ts).
    const user = await prisma.user.update({
      where: { id: userId },
      data: { sessionVersion: { increment: 1 } },
    });

    await logAdminAction(session, "user.forceLogout", `Force-logged-out ${user.email}`);

    revalidatePath("/admin/users");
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

export const togglePromoActive = withErrorReporting(
  "admin.promo.toggle",
  async function togglePromoActive(formData: FormData) {
    const session = await requireAdmin();
    const promoId = formData.get("promoId");
    if (typeof promoId !== "string") throw new Error("Invalid promo code.");

    const promo = await prisma.promoCode.findUnique({ where: { id: promoId } });
    if (!promo) throw new Error("Promo code not found.");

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
    const titleIds = formData.getAll("titleIds").map(String);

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
