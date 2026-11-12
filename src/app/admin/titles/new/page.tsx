import { prisma } from "@/lib/prisma";
import { createTitle } from "@/app/actions/admin";
import TitleForm from "@/components/admin/TitleForm";
import { requireAdmin } from "@/lib/dal";

export default async function NewTitlePage() {
  // Layouts aren't re-run on every client navigation, so each page checks for
  // itself (against the database, not just the login cookie).
  await requireAdmin();
  const genres = await prisma.genre.findMany({ orderBy: { name: "asc" } });

  return (
    <div>
      <h1 className="text-xl font-semibold">New Title</h1>
      <TitleForm genres={genres} action={createTitle} submitLabel="Create Title" />
    </div>
  );
}
