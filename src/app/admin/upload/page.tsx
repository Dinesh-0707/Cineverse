import { prisma } from "@/lib/prisma";
import UploadNewForm from "@/components/admin/UploadNewForm";
import { requireAdmin } from "@/lib/dal";

export default async function UploadNewPage() {
  // Layouts aren't re-run on every client navigation, so each page checks for
  // itself (against the database, not just the login cookie).
  await requireAdmin();
  const genres = await prisma.genre.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="max-w-3xl">
      <h1 className="text-xl font-semibold">Upload New</h1>
      <UploadNewForm genres={genres} />
    </div>
  );
}
