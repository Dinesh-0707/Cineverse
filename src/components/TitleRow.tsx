import TitleCard from "@/components/TitleCard";

type RowTitle = {
  id: string;
  slug: string;
  name: string;
  posterUrl: string;
  releaseYear: number;
  maturityRating: string;
  description?: string;
  trailerUrl?: string;
  ratingAvg?: number;
  ratingCount?: number;
};

export default function TitleRow({
  heading,
  titles,
}: {
  heading: string;
  titles: RowTitle[];
}) {
  if (titles.length === 0) return null;

  return (
    <section className="px-6 sm:px-12">
      <h2 className="mb-3 text-lg font-semibold sm:text-xl">{heading}</h2>
      <div className="cv-scroll-row flex gap-3 overflow-x-auto pb-4">
        {titles.map((title) => (
          <TitleCard key={title.id} title={title} />
        ))}
      </div>
    </section>
  );
}
