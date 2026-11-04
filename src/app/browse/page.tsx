import { getCurrentProfile, getCurrentUser } from "@/lib/dal";
import {
  getBecauseYouWatched,
  getCollections,
  getContinueWatching,
  getFeaturedTitle,
  getGenreRows,
  getKidsTitles,
  getMyList,
  getNewAndHot,
  getTop10Today,
} from "@/lib/catalog";
import Navbar from "@/components/Navbar";
import HeroBanner from "@/components/HeroBanner";
import TitleRow from "@/components/TitleRow";
import Top10Row from "@/components/Top10Row";
import KidsBrowse from "@/components/KidsBrowse";

export default async function BrowsePage() {
  const user = await getCurrentUser();
  const profile = await getCurrentProfile();

  if (profile.isKids) {
    const kidsTitles = await getKidsTitles();
    return <KidsBrowse profileName={profile.name} titles={kidsTitles} />;
  }

  const [featured, genreRows, continueWatching, myList, recommended, top10, newAndHot, collections] =
    await Promise.all([
      getFeaturedTitle(),
      getGenreRows(),
      getContinueWatching(profile.id),
      getMyList(profile.id),
      getBecauseYouWatched(profile.id),
      getTop10Today(),
      getNewAndHot(),
      getCollections(),
    ]);

  return (
    <div className="min-h-screen pb-16">
      <Navbar
        profileName={profile.name}
        avatarColor={profile.avatarColor}
        isAdmin={user.role === "ADMIN"}
      />

      <div className="-mt-20">
        {featured && <HeroBanner title={featured} />}

        {!featured && genreRows.length === 0 && top10.length === 0 && newAndHot.length === 0 && (
          <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
            <h1 className="text-2xl font-bold">Nothing to watch yet</h1>
            <p className="mt-2 max-w-sm text-sm text-muted">
              New titles are on their way. Check back soon.
            </p>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-8">
          <TitleRow heading="Continue Watching" titles={continueWatching} />
          <Top10Row titles={top10} />
          <TitleRow heading="New & Hot" titles={newAndHot} />
          <TitleRow heading="My List" titles={myList} />
          {recommended.sourceTitle && (
            <TitleRow
              heading={`Because You Watched ${recommended.sourceTitle.name}`}
              titles={recommended.titles}
            />
          )}
          {genreRows.map((row) => (
            <TitleRow key={row.id} heading={row.name} titles={row.titles} />
          ))}
          {collections.map((c) => (
            <TitleRow key={c.id} heading={c.name} titles={c.titles} />
          ))}
        </div>
      </div>
    </div>
  );
}
