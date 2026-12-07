import { auth } from "@/lib/auth";
import { can, requirePermission } from "@/lib/rbac";
import { HomepageManager } from "./HomepageManager";
import { WhyUsEditor } from "./WhyUsEditor";

export const metadata = { title: "Homepage Editor" };

export default async function HomepagePage() {
  await requirePermission("homepage", "view");

  const session = await auth();
  const role = session!.user.role;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Homepage Editor</h1>
        <p className="mt-1 text-sm text-white/40">
          Edit the hero section, preview your changes, then publish. The numbers section is further down.
        </p>
      </div>
      <HomepageManager canPublish={can(role, "homepage", "publish")} />
      <WhyUsEditor canEdit={can(role, "homepage", "publish")} />
    </div>
  );
}
