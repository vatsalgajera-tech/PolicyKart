import { requireRole } from "@/lib/auth";
import PanelShell from "@/components/layout/PanelShell";

export default async function AgentLayout({ children }) {
  const user = await requireRole("agent");
  return (
    <PanelShell role="agent" panelLabel="Agent Panel" user={user}>
      {children}
    </PanelShell>
  );
}
