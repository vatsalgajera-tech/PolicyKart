"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import LogoutButton from "@/components/ui/LogoutButton";

const navItems = [
  { label: "Dashboard", href: "/admin/dashboard" },
  { label: "Agents", href: "/admin/agents" },
  { label: "Companies", href: "/admin/companies" },
  { label: "Policies", href: "/admin/policies" },
  { label: "Categories", href: "/admin/categories" },
  { label: "Customers", href: "/admin/customers" },
  { label: "Applications", href: "/admin/applications" },
  { label: "Payments", href: "/admin/payments" },
  { label: "Claims", href: "/admin/claims" },
  { label: "Revenue & Commissions", href: "/admin/revenue" },
  { label: "Reports", href: "/admin/reports" },
  { label: "Profile", href: "/admin/profile" }
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile toggle button */}
      <div className="md:hidden bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-between">
        <span className="text-sm font-medium text-gray-700">Menu</span>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 rounded hover:bg-gray-200"
          aria-label="Toggle sidebar"
        >
          {open ? "Close" : "Open"}
        </button>
      </div>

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
                className={`block px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive
                  ? "bg-[#115e59] text-white font-semibold"
                  : "text-gray hover:bg-[#115e59] hover:text-white"
                  }`}
              >
                {item.label}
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
