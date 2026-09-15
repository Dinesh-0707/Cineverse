import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/dal";
import { isUploadedFile, saveUpload } from "@/lib/uploads";

// Deliberately a Route Handler, not a Server Action: Server Action bodies
// all share one global size ceiling (see experimental.serverActions in
// next.config.ts), so raising it for admin media uploads would also raise
// it for every public, unauthenticated action (login, signup, password
// reset). Route Handlers aren't subject to that setting, so large uploads
// live here and everything else keeps a small default.
//
// NOTE: src/proxy.ts's matcher excludes "/api/*" entirely (see
// src/lib/admin-routing.ts), so this route gets none of the usual
// admin-subdomain/auth handling from middleware — requireAdmin() below is
// the only gate.
export async function POST(request: Request) {
  await requireAdmin();

  const formData = await request.formData();
  const file = formData.get("file");
  const kind = formData.get("kind");

  if (!isUploadedFile(file)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }
  if (kind !== "image" && kind !== "video") {
    return NextResponse.json({ error: "Invalid upload kind." }, { status: 400 });
  }

  const result = await saveUpload(file, kind, kind === "image" ? "posters" : "videos");
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ url: result.url });
}
