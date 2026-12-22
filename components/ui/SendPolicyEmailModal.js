"use client";

import EmailActionModal from "@/components/ui/EmailActionModal";

export default function SendPolicyEmailModal({
  open,
  link,
  onClose,
  onSent,
}) {
  if (!link) return null;

  const customerName = link.customer?.name || link.customer_name || "Customer";
  const initialEmail = link.customer?.email || link.customer_email || "";

  async function handleSubmitEmail(email) {
    const res = await fetch("/api/v1/agent/links/send-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: link.token,
        email,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { error: data.message || "Failed to send email." };
    }
    onSent?.(email);
    return {
      success: data.message || `Policy link sent to ${email}.`,
    };
  }

  return (
    <EmailActionModal
      open={open}
      onClose={onClose}
      title="Send Policy Link via Email"
      subtitle={
        <>
          Send the personalized policy selection link to{" "}
          <span className="font-semibold text-[#0f172a]">{customerName}</span>.
        </>
      }
      inputLabel="Customer Email Address"
      placeholder="customer@example.com"
      submitLabel="Send Email"
      loadingLabel="Sending..."
      invalidEmailMessage="Please enter a valid recipient email address."
      initialEmail={initialEmail}
      onSubmitEmail={handleSubmitEmail}
      icon={
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
          />
        </svg>
      }
    >
      <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 text-[11px] text-slate-600 space-y-1">
        <div className="font-semibold text-slate-700">Unique Policy Selection Link</div>
        <div className="font-mono text-[#0f766e] break-all">
          {typeof window !== "undefined"
            ? `${window.location.origin}/link/${link.token}`
            : `/link/${link.token}`}
        </div>
      </div>
    </EmailActionModal>
  );
}
