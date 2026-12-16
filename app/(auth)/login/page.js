"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const ROLES = [
  { key: "admin", label: "Admin" },
  { key: "agent", label: "Agent" },
  { key: "customer", label: "Customer" },
];

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState("admin");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Handle form submission
  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      // Call API /api/v1/auth/login - Pass role, identifier and password
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, identifier, password }),
      });

      // Check response status
      const data = await res.json();

      // If response is not ok, set error message
      if (!res.ok) {
        setError(data.message || "Login failed");
        return;
      }

      // If response is ok, redirect user
      router.push(data.redirect);
      router.refresh();
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow p-8">
        <h1 className="text-2xl font-bold text-center">Sign in to PolicyKart</h1>
        <p className="text-center text-gray-500 mb-6 text-sm">Access your Admin, Verified Agent, or Policyholder account.</p>

        <div className="grid grid-cols-3 gap-2 mb-6">
          {/* Map through ROLES and create a button for each role */}
          {ROLES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRole(r.key)}
              className={`py-2 rounded-lg text-sm font-medium border ${role === r.key ? "bg-[#115e59] text-white border-[#115e59]" : "bg-white text-black border-[#115e59]"
                }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {/* Form for login */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            className="w-full border rounded-lg px-3 py-2"
            placeholder="Email, mobile or user ID"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
          />
          <div className="relative">
            <input
              className="w-full border rounded-lg px-3 py-2 pr-16"
              type={show ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShow(!show)}
              className="absolute right-3 top-3 text-sm text-[#115e59]"
            >
              {show ? "Hide" : "Show"}
            </button>
          </div>
          {/* Display error message if any */}
          {error && <p className="text-center text-sm text-red-600">{error}</p>}

          <button
            disabled={loading}
            className="w-full bg-[#115e59] text-white rounded-lg py-2 font-medium disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        <div className="flex justify-between mt-4 text-sm">
          <a href="/forgot-password" className="text-[#115e59]">Forgot password?</a>
          <a href="/register" className="text-[#115e59]">Register as Agent</a>
        </div>
      </div>
    </div>
  );
}