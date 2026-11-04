"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentProfile, verifySession } from "@/lib/dal";
import { getAccessibleTitle } from "@/lib/access";
import { ReviewFormSchema, ReviewFormState } from "@/lib/definitions";

export async function submitReview(
  titleId: string,
  slug: string,
  _state: ReviewFormState,
  formData: FormData
): Promise<ReviewFormState> {
  const profile = await getCurrentProfile();
  const session = await verifySession();

  // Kids profiles have no free-text input, and the title must be one this
  // profile can see (the id is client-supplied).
  if (profile.isKids) return { message: "Reviews aren't available on Kids profiles." };
  const title = await getAccessibleTitle(profile, titleId, { isAdmin: session.role === "ADMIN" });
  if (!title) return { message: "That title isn't available." };

  const validatedFields = ReviewFormSchema.safeParse({
    rating: formData.get("rating"),
    comment: formData.get("comment") || undefined,
  });

  if (!validatedFields.success) {
    return { errors: validatedFields.error.flatten().fieldErrors };
  }

  await prisma.review.upsert({
    where: { profileId_titleId: { profileId: profile.id, titleId } },
    create: { profileId: profile.id, titleId, ...validatedFields.data },
    update: { ...validatedFields.data },
  });

  const agg = await prisma.review.aggregate({
    where: { titleId },
    _avg: { rating: true },
    _count: { rating: true },
  });

  await prisma.title.update({
    where: { id: titleId },
    data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count.rating },
  });

  revalidatePath(`/title/${slug}`);
  revalidatePath("/browse");
  revalidatePath("/theatre");
  return { message: "Review saved." };
}
