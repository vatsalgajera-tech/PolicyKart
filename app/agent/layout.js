import { requireRole } from "@/lib/auth";
import AgentSidebar from "@/components/layout/AgentSidebar";

export default async function AgentLayout({ children }) {
  const user = await requireRole("agent");
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="flex justify-between items-center bg-white shadow-sm border-b border-gray-200 px-6 py-3">
        <b className="text-xl">PolicyKart<p className="text-xs">Agent Panel</p></b>

        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">{user.name} [ {user.user_code} ]</span>

        </div>
      </header>
      <div className="flex flex-col md:flex-row flex-1">
        <AgentSidebar />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}