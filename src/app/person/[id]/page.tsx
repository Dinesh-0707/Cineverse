import Image from "next/image";
import { notFound } from "next/navigation";
import { getCurrentProfile, getCurrentUser } from "@/lib/dal";
import { getPersonWithCredits } from "@/lib/catalog";
import Navbar from "@/components/Navbar";
import TitleCard from "@/components/TitleCard";

export default async function PersonPage({
  params,
}: PageProps<"/person/[id]">) {
  const { id } = await params;
  const user = await getCurrentUser();
  const profile = await getCurrentProfile();

  const result = await getPersonWithCredits(id, { kidsOnly: profile.isKids });
  if (!result) notFound();
  const { person, titles } = result;

  return (
    <div className="min-h-screen pb-16">
      <Navbar
        profileName={profile.name}
        avatarColor={profile.avatarColor}
        isAdmin={user.role === "ADMIN"}
        isKids={profile.isKids}
      />

      <div className="px-6 pt-4 sm:px-12">
        <div className="flex items-center gap-5">
          <div className="relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-full border border-border sm:h-28 sm:w-28">
            <Image
              src={person.photoUrl}
              alt={person.name}
              fill
              className="object-cover"
              sizes="112px"
            />
          </div>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">{person.name}</h1>
            <p className="mt-1 text-sm text-muted">
              Appears in {titles.length} title{titles.length === 1 ? "" : "s"} on Cineverse
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          {titles.map((title) => (
            <TitleCard key={title.id} title={title} />
          ))}
        </div>

        {titles.length === 0 && (
          <p className="mt-16 text-center text-muted">No published titles yet.</p>
        )}
      </div>
    </div>
  );
}
