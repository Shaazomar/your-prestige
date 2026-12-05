import { auth } from "@/lib/auth";
import { can, requirePermission } from "@/lib/rbac";
import { VideosManager } from "./VideosManager";
import { SiteVideos } from "./SiteVideos";
import { ShowcaseVideos } from "./ShowcaseVideos";

export const metadata = { title: "Videos" };

export default async function VideosPage() {
  await requirePermission("videos", "view");

  const session = await auth();
  const role = session!.user.role;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Videos</h1>
        <p className="mt-1 text-sm text-white/40">
          Showroom films and video reviews — YouTube, Vimeo or direct uploads.
        </p>
      </div>
      <VideosManager
        permissions={{
          create: can(role, "videos", "create"),
          edit: can(role, "videos", "edit"),
          delete: can(role, "videos", "delete"),
        }}
      />

      <div className="border-t border-white/10 pt-6">
        <h2 className="mb-4 text-xl font-semibold tracking-tight">Website videos</h2>
        <div className="mb-6">
          <ShowcaseVideos
            permissions={{
              create: can(role, "videos", "create"),
              edit: can(role, "videos", "edit"),
              delete: can(role, "videos", "delete"),
            }}
          />
        </div>
        <SiteVideos
          home={can(role, "homepage", "view") ? { canEdit: can(role, "homepage", "publish") } : null}
          brands={can(role, "brands", "view") ? { canEdit: can(role, "brands", "edit") } : null}
        />
      </div>
    </div>
  );
}
