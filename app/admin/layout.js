import { requireRole } from "@/lib/auth";
import LogoutButton from "@/components/ui/LogoutButton";

export default async function AdminLayout({ children }) {
  const user = await requireRole("admin");
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="flex justify-between items-center bg-white shadow px-6 py-3">
        <b>PolicyKart Admin</b>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">{user.name} ({user.user_code})</span>
          <LogoutButton />
        </div>
      </header>
      <main className="p-6">{children}</main>
    </div>
  );
}