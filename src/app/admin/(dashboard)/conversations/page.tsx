import { auth } from "@/lib/auth";
import { can, requirePermission } from "@/lib/rbac";
import { ConversationsManager } from "./ConversationsManager";

export const metadata = { title: "AI Conversations" };

export default async function ConversationsPage() {
  await requirePermission("conversations", "view");

  const session = await auth();
  const role = session!.user.role;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Chat Conversations</h1>
        <p className="mt-1 text-sm text-white/40">
          Every chat with the website assistant is logged here. Review transcripts and extract leads.
        </p>
      </div>
      <ConversationsManager
        permissions={{
          edit: can(role, "conversations", "edit"),
          delete: can(role, "conversations", "delete"),
        }}
      />
    </div>
  );
}
