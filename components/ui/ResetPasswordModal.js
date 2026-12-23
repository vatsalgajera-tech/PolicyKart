"use client";

import EmailActionModal from "@/components/ui/EmailActionModal";

// Method called from Login page
export default function ResetPasswordModal({ open, onClose }) {
  async function handleSubmitEmail(email) {
    const res = await fetch("/api/v1/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { error: data.message || "Unable to send reset link." };
    }
    return {
      success: data.message || "A password reset link has been sent to your email.",
    };
  }

  return (
    <EmailActionModal
      open={open}
      onClose={onClose}
      title="Reset Password"
      subtitle="Enter your registered email address and we will send you a secure reset link."
      inputLabel="Registered Email Address"
      placeholder="you@example.com"
      submitLabel="Send Reset Link"
      loadingLabel="Sending..."
      onSubmitEmail={handleSubmitEmail}
      icon={
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z"
          />
        </svg>
      }
    />
  );
}
