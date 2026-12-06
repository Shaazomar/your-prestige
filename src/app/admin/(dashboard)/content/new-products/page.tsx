import { auth } from "@/lib/auth";
import { can, requirePermission } from "@/lib/rbac";
import { NewProductsManager } from "./NewProductsManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "New Products" };

export default async function NewProductsPage() {
  await requirePermission("products", "view");
  const session = await auth();
  const role = session!.user.role;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New Products</h1>
        <p className="mt-1 text-sm text-white/40">
          Products fetched from brand websites. They stay hidden until you publish them. Check the picture and
          category, then publish, or remove the ones you don&apos;t want.
        </p>
      </div>
      <NewProductsManager canEdit={can(role, "products", "edit")} canDelete={can(role, "products", "delete")} />
    </div>
  );
}
