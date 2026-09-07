import { redirect } from "next/navigation";
import { getCurrentProfile, getCurrentUser } from "@/lib/dal";
import { getTheatreTitles } from "@/lib/catalog";
import { hasTheatreAccess } from "@/lib/tickets";
import Navbar from "@/components/Navbar";
import TheatreCard from "@/components/TheatreCard";

export default async function TheatrePage() {
  const user = await getCurrentUser();
  const profile = await getCurrentProfile();
  if (profile.isKids) redirect("/browse");
  const titles = await getTheatreTitles();
  const accessByTitle = new Map(
    await Promise.all(
      titles.map(async (t) => [t.id, await hasTheatreAccess(user, profile.id, t.id)] as const)
    )
  );

  return (
    <div className="min-h-screen pb-16">
      <Navbar
        profileName={profile.name}
        avatarColor={profile.avatarColor}
        isAdmin={user.role === "ADMIN"}
      />

      <div className="border-b border-border bg-[radial-gradient(ellipse_at_top,_rgba(232,185,35,0.16),_transparent_60%)] px-6 pb-10 pt-4 sm:px-12">
        <span className="cv-gradient-text text-xs font-bold uppercase tracking-[0.3em]">
          Cineverse Theatre
        </span>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-5xl">
          Newly released. Best in class.
        </h1>
        <p className="mt-3 max-w-xl text-sm text-muted sm:text-base">
          The latest arrivals, presented in our premium player with Dolby
          Atmos audio and up to 4K Ultra HD quality options.
        </p>
      </div>

      <div className="mt-8 grid gap-6 px-6 sm:px-12 lg:grid-cols-2">
        {titles.map((title) => (
          <TheatreCard key={title.id} title={title} canWatch={accessByTitle.get(title.id)} />
        ))}
      </div>

      {titles.length === 0 && (
        <p className="px-6 py-16 text-center text-muted sm:px-12">
          No theatre releases yet — check back soon.
        </p>
      )}
    </div>
  );
}
