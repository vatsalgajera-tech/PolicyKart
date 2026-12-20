import { requireRole } from "@/lib/auth";
import PanelShell from "@/components/layout/PanelShell";

export default async function CustomerLayout({ children }) {
  const user = await requireRole("customer");
  return (
    <PanelShell role="customer" panelLabel="Customer Panel" user={user}>
      {children}
    </PanelShell>
  );
}
