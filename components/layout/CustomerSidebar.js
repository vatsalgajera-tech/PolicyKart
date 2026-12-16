"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import LogoutButton from "@/components/ui/LogoutButton";
import SidebarIcon from "@/components/layout/SidebarIcon";

const navItems = [
    { label: "Dashboard", href: "/customer/dashboard", icon: "dashboard" },
    { label: "Applications", href: "/customer/applications", icon: "applications" },
    { label: "Policies", href: "/customer/policies", icon: "policies" },
    { label: "Payments", href: "/customer/payments", icon: "payments" },
    { label: "Claims", href: "/customer/claims", icon: "claims" },
    { label: "Documents", href: "/customer/reports", icon: "reports" },
    { label: "Profile", href: "/customer/profile", icon: "profile" }
];

export default function CustomerSidebar() {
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
