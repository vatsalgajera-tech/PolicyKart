import { requireRole } from "@/lib/auth";
import CustomerSidebar from "@/components/layout/CustomerSidebar";
import Footer from "@/components/layout/Footer";

export default async function CustomerLayout({ children }) {
  const user = await requireRole("customer");
  return (
    <div className="h-screen overflow-hidden bg-gray-50 flex flex-col">
      <header className="shrink-0 z-30 flex justify-between items-center bg-white/95 backdrop-blur-sm shadow-sm border-b border-[#e2e8f0] px-6 py-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[9px] bg-gradient-to-br from-[#0f766e] to-[#0d9488] flex items-center justify-center text-white shadow-sm">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
            </svg>
          </div>
          <div className="leading-tight">
            <span className="text-lg font-extrabold tracking-[-0.02em] bg-gradient-to-br from-[#0f172a] to-[#0f766e] bg-clip-text text-transparent">
              PolicyKart
            </span>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0f766e]">Customer Panel</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 bg-[#f8fafc] border border-[#e2e8f0] rounded-full pl-1.5 pr-2.5 py-1">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#0f766e] to-[#0d9488] text-white text-xs font-bold flex items-center justify-center shrink-0">
            {user.name?.charAt(0)?.toUpperCase() || "C"}
          </div>
          <span className="text-sm font-semibold text-[#0f172a]">{user.name}</span>
          <span className="text-xs font-medium text-[#0f766e] bg-[#f0fdfa] border border-[#ccfbf1] px-2 py-0.5 rounded-full">
            {user.user_code}
          </span>
        </div>
      </header>
      <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
        <CustomerSidebar />
        <main className="flex-1 overflow-y-auto flex flex-col pk-page-transition">
          <div className="flex-1 p-6">{children}</div>
          <Footer />
        </main>
      </div>
    </div>
  );
}