import { prisma } from "@/lib/prisma";
import UploadNewForm from "@/components/admin/UploadNewForm";

export default async function UploadNewPage() {
  const genres = await prisma.genre.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="max-w-3xl">
      <h1 className="text-xl font-semibold">Upload New</h1>
      <UploadNewForm genres={genres} />
    </div>
  );
}
