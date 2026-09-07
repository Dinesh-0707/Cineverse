import { prisma } from "@/lib/prisma";
import { createTitle } from "@/app/actions/admin";
import TitleForm from "@/components/admin/TitleForm";

export default async function NewTitlePage() {
  const genres = await prisma.genre.findMany({ orderBy: { name: "asc" } });

  return (
    <div>
      <h1 className="text-3xl font-bold">New Title</h1>
      <TitleForm genres={genres} action={createTitle} submitLabel="Create Title" />
    </div>
  );
}
