import { getCurrentUser } from "@/lib/dal";
import ProfileGrid from "@/components/ProfileGrid";

export default async function ProfilesPage() {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-16">
      <ProfileGrid profiles={user.profiles} />
    </div>
  );
}
