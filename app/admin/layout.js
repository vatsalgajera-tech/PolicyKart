import { requireRole } from "@/lib/auth";
import PanelShell from "@/components/layout/PanelShell";

export default async function AdminLayout({ children }) {
  const user = await requireRole("admin");
  return (
    <PanelShell role="admin" panelLabel="Admin Panel" user={user}>
      {children}
    </PanelShell>
  );
}
