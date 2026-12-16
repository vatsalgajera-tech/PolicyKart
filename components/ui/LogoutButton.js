"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton() {
    const router = useRouter();
    async function logout() {
        await fetch("/api/v1/auth/logout", { method: "POST" });
        router.push("/login");
        router.refresh();
    }
    return (
        <button
            onClick={logout}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#fef2f2] hover:bg-[#b91c1c] text-[#991b1b] hover:text-white border border-[#fecaca] hover:border-[#b91c1c] font-semibold text-sm px-4 py-2 rounded-[9px] transition-colors cursor-pointer"
        >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
            </svg>
            <span>Sign Out</span>
        </button>
    );
}