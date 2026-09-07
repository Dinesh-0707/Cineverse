"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/dal";
import { setProfileId, clearProfileId } from "@/lib/session";
import { ProfileFormSchema } from "@/lib/definitions";

const MAX_PROFILES = 5;

export async function createProfile(_state: unknown, formData: FormData) {
  const session = await verifySession();

  const validatedFields = ProfileFormSchema.safeParse({
    name: formData.get("name"),
    avatarColor: formData.get("avatarColor"),
    isKids: formData.get("isKids") === "on",
  });

  if (!validatedFields.success) {
    return { errors: validatedFields.error.flatten().fieldErrors };
  }

  const count = await prisma.profile.count({ where: { userId: session.userId } });
  if (count >= MAX_PROFILES) {
    return { message: `You can have at most ${MAX_PROFILES} profiles.` };
  }

  await prisma.profile.create({
    data: { ...validatedFields.data, userId: session.userId },
  });

  revalidatePath("/profiles");
  return { success: true };
}

export async function selectProfile(formData: FormData) {
  const session = await verifySession();
  const profileId = formData.get("profileId");

  if (typeof profileId !== "string") {
    throw new Error("Invalid profile.");
  }

  const profile = await prisma.profile.findFirst({
    where: { id: profileId, userId: session.userId },
  });
  if (!profile) {
    throw new Error("Profile not found.");
  }

  await setProfileId(profile.id);
  redirect("/browse");
}

export async function deleteProfile(formData: FormData) {
  const session = await verifySession();
  const profileId = formData.get("profileId");

  if (typeof profileId !== "string") {
    throw new Error("Invalid profile.");
  }

  await prisma.profile.deleteMany({
    where: { id: profileId, userId: session.userId },
  });

  await clearProfileId();
  revalidatePath("/profiles");
}
