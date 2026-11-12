import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile, getCurrentUser } from "@/lib/dal";
import { getTrendingSearches, searchTitles } from "@/lib/catalog";
import Navbar from "@/components/Navbar";
import TitleCard from "@/components/TitleCard";
import SearchBox from "@/components/SearchBox";

export default async function SearchPage({
  searchParams,
}: PageProps<"/browse/search">) {
  const user = await getCurrentUser();
  const profile = await getCurrentProfile();
  if (profile.isKids) redirect("/browse");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";

  const [results, trending] = await Promise.all([
    q ? searchTitles(q) : Promise.resolve([]),
    !q ? getTrendingSearches() : Promise.resolve([]),
  ]);

  return (
    <div className="min-h-screen pb-16">
      <Navbar
        profileName={profile.name}
        avatarColor={profile.avatarColor}
        isAdmin={user.role === "ADMIN"}
      />

      <div className="px-6 pt-4 sm:px-12">
        <SearchBox initialQuery={q} />

        {q && (
          <p className="mt-6 text-sm text-muted">
            {results.length} result{results.length === 1 ? "" : "s"} for &ldquo;{q}&rdquo;
          </p>
        )}

        {!q && trending.length > 0 && (
          <div className="mt-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
              Trending Searches
            </h2>
            <div className="flex flex-wrap gap-2">
              {trending.map((term) => (
                <Link
                  key={term}
                  href={`/browse/search?q=${encodeURIComponent(term)}`}
                  className="rounded-full border border-border px-4 py-1.5 text-sm capitalize hover:border-accent hover:text-accent"
                >
                  {term}
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          {results.map((title) => (
            <TitleCard key={title.id} title={title} />
          ))}
        </div>

        {q && results.length === 0 && (
          <div className="mt-12 text-center">
            <p className="text-lg font-semibold">Nothing found for &ldquo;{q}&rdquo;</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
              Check the spelling, try a shorter word, or search by a title, actor or genre.
            </p>
            <Link
              href="/browse"
              className="cv-gradient-bg mt-6 inline-block rounded-md px-6 py-2.5 text-sm font-semibold text-black"
            >
              Browse everything
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
