"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import LogoutButton from "@/components/ui/LogoutButton";

const navItems = [
    { label: "Dashboard", href: "/agent/dashboard" },
    { label: "Companies", href: "/agent/companies" },
    { label: "Policies", href: "/agent/policies" },
    { label: "Customers", href: "/agent/customers" },
    { label: "Control Panel(Link)", href: "/agent/control-panel" },
    { label: "Applications", href: "/agent/applications" },
    { label: "Payments", href: "/agent/payments" },
    { label: "Earnings", href: "/agent/earnings" },
    { label: "Claims", href: "/agent/claims" },
    { label: "Reports", href: "/agent/reports" },
    { label: "Profile", href: "/agent/profile" }
];

export default function AgentSidebar() {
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
