"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import LogoutButton from "@/components/ui/LogoutButton";
import SidebarIcon from "@/components/layout/SidebarIcon";

const navItems = [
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
  { label: "Settings", href: "/admin/profile", icon: "settings" }
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Sidebar */}
      <aside
        className={`${open ? "flex" : "hidden"
          } md:flex flex-col justify-between w-full md:w-64 shrink-0 bg-white border-r border-gray-200 min-h-[calc(100vh-56px)]`}
      >
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`pk-sidebar-link ${isActive ? "active" : ""}`}
              >
                <SidebarIcon name={item.icon} />
                <span>{item.label}</span>
              </Link>

            );
          })}

        </nav>
        <div className="p-5 flex justify-center bg-white">
          <LogoutButton />
        </div>
      </aside>
    </>
  );
}
