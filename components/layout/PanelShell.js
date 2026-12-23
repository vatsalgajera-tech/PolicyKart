"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import LogoutButton from "@/components/ui/LogoutButton";
import SidebarIcon from "@/components/layout/SidebarIcon";
import ThemeToggle from "@/components/ui/ThemeToggle";

const NAV_ITEMS = {
  admin: [
    { label: "Dashboard", href: "/admin/dashboard", icon: "dashboard" },
    { label: "Agents", href: "/admin/agents", icon: "agents" },
    { label: "Company Requests", href: "/admin/company-requests", icon: "companies" },
    { label: "Companies", href: "/admin/companies", icon: "companies" },
    { label: "Policies", href: "/admin/policies", icon: "policies" },
    { label: "Categories", href: "/admin/categories", icon: "categories" },
    { label: "Customers", href: "/admin/customers", icon: "customers" },
    { label: "Applications", href: "/admin/applications", icon: "applications" },
    { label: "Payments", href: "/admin/payments", icon: "payments" },
    { label: "Claims", href: "/admin/claims", icon: "claims" },
    { label: "Agent Commissions", href: "/admin/revenue", icon: "revenue" },
    { label: "Platform Revenue", href: "/admin/platform-revenue", icon: "platform" },
    { label: "Reports", href: "/admin/reports", icon: "reports" },
    { label: "Settings", href: "/admin/profile", icon: "settings" },
  ],
  agent: [
    { label: "Dashboard", href: "/agent/dashboard", icon: "dashboard" },
    { label: "Companies", href: "/agent/companies", icon: "companies" },
    { label: "Policies", href: "/agent/policies", icon: "policies" },
    { label: "Customers", href: "/agent/customers", icon: "customers" },
    { label: "Link Generation", href: "/agent/control-panel", icon: "link" },
    { label: "Link History", href: "/agent/link-history", icon: "reports" },
    { label: "Applications", href: "/agent/applications", icon: "applications" },
    { label: "Payments", href: "/agent/payments", icon: "payments" },
    { label: "Earnings", href: "/agent/earnings", icon: "revenue" },
    { label: "Claims", href: "/agent/claims", icon: "claims" },
    { label: "Reports", href: "/agent/reports", icon: "reports" },
    { label: "Profile", href: "/agent/profile", icon: "profile" },
  ],
  customer: [
    { label: "Dashboard", href: "/customer/dashboard", icon: "dashboard" },
    { label: "Applications", href: "/customer/applications", icon: "applications" },
    { label: "Policies", href: "/customer/policies", icon: "policies" },
    { label: "Payments", href: "/customer/payments", icon: "payments" },
    { label: "Claims", href: "/customer/claims", icon: "claims" },
    { label: "Documents", href: "/customer/reports", icon: "reports" },
    { label: "Profile", href: "/customer/profile", icon: "profile" },
  ],
};

export default function PanelShell({ role, panelLabel, user, children }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navItems = NAV_ITEMS[role] || [];

  return (
    <div className="pk-shell h-screen h-dvh overflow-hidden bg-gray-50 flex flex-col">
      <header className="pk-topbar shrink-0 z-30 flex justify-between items-center gap-2 bg-white/95 backdrop-blur-sm shadow-sm border-b border-[#e2e8f0] px-3 sm:px-6 py-2.5 sm:py-3">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-[9px] border border-[#e2e8f0] bg-white text-[#0f172a] hover:bg-[#f8fafc] cursor-pointer shrink-0"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>

          <div className="w-8 h-8 rounded-[9px] bg-gradient-to-br from-[#0f766e] to-[#0d9488] flex items-center justify-center text-white shadow-sm shrink-0">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
              />
            </svg>
          </div>
          <div className="leading-tight min-w-0">
            <span className="text-base sm:text-lg font-extrabold tracking-[-0.02em] bg-gradient-to-br from-[#0f172a] to-[#0f766e] bg-clip-text text-transparent block truncate">
              PolicyKart
            </span>
            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#0f766e] truncate">
              {panelLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 max-w-[65%] sm:max-w-none">
          <ThemeToggle />
          <div className="flex items-center gap-2 bg-[#f8fafc] border border-[#e2e8f0] rounded-full pl-1.5 pr-2.5 py-1 min-w-0">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#0f766e] to-[#0d9488] text-white text-xs font-bold flex items-center justify-center shrink-0">
              {user.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <span className="text-xs sm:text-sm font-semibold text-[#0f172a] truncate max-w-[110px] sm:max-w-none">
              {user.name}
            </span>
            <span className="hidden sm:inline-flex text-xs font-medium text-[#0f766e] bg-[#f0fdfa] border border-[#ccfbf1] px-2 py-0.5 rounded-full shrink-0">
              {user.user_code}
            </span>
          </div>
        </div>
      </header>

      <div className="pk-shell-body relative flex flex-1 min-h-0 overflow-hidden">
        {mobileOpen && (
          <div
            onClick={() => setMobileOpen(false)}
            className="md:hidden fixed inset-0 z-40 bg-[#0f172a]/40 backdrop-blur-[2px]"
          />
        )}

        <aside
          className={`pk-sidebar fixed inset-y-0 left-0 z-50 w-64 md:static md:z-auto flex flex-col justify-between shrink-0 bg-white border-r border-gray-200 transition-transform duration-200 ease-out md:transform-none ${
            mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
          }`}
        >
          <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-[#e2e8f0]">
            <span className="text-sm font-bold text-[#0f172a]">{panelLabel}</span>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none px-1 cursor-pointer"
            >
              ×
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-3 space-y-1">
            {navItems.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`pk-sidebar-link ${isActive ? "active" : ""}`}
                >
                  <SidebarIcon name={item.icon} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="p-4 sm:p-5 flex justify-center bg-white border-t border-[#f1f5f9]">
            <LogoutButton />
          </div>
        </aside>

        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden flex flex-col pk-page-transition">
          <div className="flex-1 min-h-full p-3 sm:p-5 lg:p-6 min-w-0 flex flex-col *:w-full">{children}</div>
        </main>
      </div>
    </div>
  );
}
