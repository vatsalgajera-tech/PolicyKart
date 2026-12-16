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
        <button onClick={logout} className="border-1 hover:bg-red-500 hover:text-white hover:font-bold px-20 py-1 rounded">
            Logout
        </button>
    );
}