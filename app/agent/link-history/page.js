"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ConfirmModal from "@/components/ui/ConfirmModal";
import SendPolicyEmailModal from "@/components/ui/SendPolicyEmailModal";

function formatDateTime(val) {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 16).replace("T", " ");
}

function formatDateOnly(val) {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export default function AgentLinkHistoryPage() {
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [historySearch, setHistorySearch] = useState("");
  const [historyStatus, setHistoryStatus] = useState("all");
  const [copiedKey, setCopiedKey] = useState("");
  const [busyLinkId, setBusyLinkId] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [emailModalLink, setEmailModalLink] = useState(null);

  async function loadLinks() {
    try {
      const res = await fetch("/api/v1/agent/links");
      const d = await res.json();
      if (Array.isArray(d.links)) {
        setLinks(d.links);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/v1/agent/links")
      .then((r) => r.json())
      .then((d) => {
        if (active && Array.isArray(d.links)) {
          setLinks(d.links);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleLinkAction(linkId, action, extra = {}) {
    setBusyLinkId(linkId);
    try {
      await fetch("/api/v1/agent/links", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ linkId, action, ...extra }),
      });
      await loadLinks();
    } finally {
      setBusyLinkId(null);
    }
  }

  function getLinkUrl(token) {
    if (typeof window === "undefined") return `/link/${token}`;
    return `${window.location.origin}/link/${token}`;
  }

  function copyText(text, key) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  const filteredLinks = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return links.filter((l) => {
      const expired = new Date(l.expires_at) <= new Date();
      const isUsed = Boolean(l.is_used);
      if (historyStatus === "active" && (expired || isUsed)) return false;
      if (historyStatus === "opened" && (!l.opened_at || expired)) return false;
      if (historyStatus === "revoked" && (!expired || isUsed)) return false;
      if (historyStatus === "used" && !isUsed) return false;
      if (!q) return true;
      return (
        l.customer_name?.toLowerCase().includes(q) ||
        l.token?.toLowerCase().includes(q) ||
        l.customer_mobile?.toLowerCase().includes(q)
      );
    });
  }, [links, historySearch, historyStatus]);

  return (
    <div className="max-w-[1560px] mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0f172a]">Link History</h1>
        <p className="text-xs text-[#64748b] mt-0.5">
          Track customer link opens and manage expiry, regeneration, or revocation.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: "all", label: `All (${links.length})` },
            { key: "active", label: "Active" },
            { key: "opened", label: "Opened" },
            { key: "used", label: "Link Used (Paid)" },
            { key: "revoked", label: "Link Revoked" },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setHistoryStatus(t.key)}
              className={`px-3.5 py-1.5 rounded-[9px] text-xs font-semibold cursor-pointer transition ${
                historyStatus === t.key
                  ? "bg-[#0f766e] text-white shadow-sm"
                  : "bg-white border border-[#e2e8f0] text-[#334155] hover:bg-[#f8fafc]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
          <input
            type="text"
            className="pk-input text-xs bg-white w-full sm:w-64"
            placeholder="Search customer, mobile, token..."
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
          />
          <Link
            href="/agent/control-panel"
            className="pk-btn pk-btn-primary px-4 py-2 text-xs whitespace-nowrap w-fit"
          >
            + Generate New Link
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="pk-card p-8 text-xs text-[#64748b] text-center">
          Loading link history...
        </div>
      ) : filteredLinks.length === 0 ? (
        <div className="pk-card p-6 text-xs text-[#64748b] text-center">
          No links found matching your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredLinks.map((l) => {
              const expired = new Date(l.expires_at) <= new Date();
              const isUsed = Boolean(l.is_used);
              const busy = busyLinkId === l.id;

              let badgeText = "Active";
              let badgeClass = "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]";
              if (isUsed && expired) {
                badgeText = "Used • Revoked";
                badgeClass = "bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]";
              } else if (isUsed) {
                badgeText = "Link Used (Paid)";
                badgeClass = "bg-[#f0fdfa] text-[#0f766e] border border-[#99f6e4]";
              } else if (expired) {
                badgeText = "Link Revoked";
                badgeClass = "bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]";
              }

              return (
                <div
                  key={l.id}
                  className="pk-card p-4 flex flex-col justify-between gap-3 hover:border-[#cbd5e1] transition"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0f172a] truncate">
                        {l.customer_name}
                      </div>
                      <div className="text-xs text-[#64748b] mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-semibold text-[#db2777]">
                          {l.token}
                        </span>
                        <span>•</span>
                        <span>{l.policies_count} policies</span>
                      </div>
                    </div>

                    <span className={`pk-badge shrink-0 ${badgeClass}`}>{badgeText}</span>
                  </div>

                  <div className="text-xs flex flex-wrap items-center gap-x-2 gap-y-1">
                    {l.opened_at ? (
                      <span className="text-[#059669] font-medium">
                        Opened {formatDateTime(l.opened_at)}
                      </span>
                    ) : (
                      <span className="text-[#dc2626] font-medium">Not opened yet</span>
                    )}
                    <span className="text-[#94a3b8]">•</span>
                    <span className="text-[#64748b]">
                      Exp: {formatDateOnly(l.expires_at)}
                    </span>
                  </div>
                  </div>

                  {expired || isUsed ? (
                    <div className="flex items-center gap-2 pt-0.5">
                      <span className="text-xs italic text-[#64748b]">Revoked</span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setConfirmState({
                            title: "Restore Policy Link",
                            message: `Restore expired/revoked link for "${l.customer_name}"?`,
                            confirmText: "Restore Link",
                            variant: "primary",
                            onConfirm: () => handleLinkAction(l.id, "restore"),
                          })
                        }
                        className="pk-btn pk-btn-sm border border-[#a7f3d0] text-[#059669] hover:bg-[#ecfdf5] cursor-pointer disabled:opacity-50"
                      >
                        Restore Link
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <a
                        href={`/link/${l.token}`}
                        target="_blank"
                        rel="noreferrer"
                        className="pk-btn pk-btn-sm border border-[#cbd5e1] text-[#334155] hover:bg-[#f8fafc]"
                      >
                        Preview
                      </a>
                      <button
                        type="button"
                        onClick={() => copyText(getLinkUrl(l.token), `copy-${l.id}`)}
                        className="pk-btn pk-btn-sm border border-[#86efac] text-[#15803d] hover:bg-[#f0fdf4] cursor-pointer"
                      >
                        {copiedKey === `copy-${l.id}` ? "Copied!" : "Resend/Copy"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEmailModalLink(l)}
                        className="pk-btn pk-btn-sm border border-[#99f6e4] text-[#0f766e] hover:bg-[#f0fdfa] cursor-pointer"
                      >
                        Send Email
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setConfirmState({
                            title: "Extend Link Expiry",
                            message: `Extend expiry by 7 days for "${l.customer_name}"?`,
                            confirmText: "Extend Expiry",
                            variant: "primary",
                            onConfirm: () => handleLinkAction(l.id, "extend", { days: 7 }),
                          })
                        }
                        className="pk-btn pk-btn-sm border border-[#cbd5e1] text-[#334155] hover:bg-[#f8fafc] cursor-pointer disabled:opacity-50"
                      >
                        Extend Expiry
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setConfirmState({
                            title: "Regenerate Link Token",
                            message: `Generate a new token for "${l.customer_name}"? The previous link URL will stop working.`,
                            confirmText: "Regenerate",
                            variant: "warning",
                            onConfirm: () => handleLinkAction(l.id, "regenerate"),
                          })
                        }
                        className="pk-btn pk-btn-sm border border-[#5eead4] text-[#0f766e] hover:bg-[#f0fdfa] cursor-pointer disabled:opacity-50"
                      >
                        Regenerate
                      </button>
                      {!expired && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            setConfirmState({
                              title: "Revoke Policy Link",
                              message: `Revoke the policy link for "${l.customer_name}"?`,
                              confirmText: "Revoke Link",
                              variant: "danger",
                              onConfirm: () => handleLinkAction(l.id, "revoke"),
                            })
                          }
                          className="pk-btn pk-btn-sm border border-[#fecaca] text-[#dc2626] hover:bg-[#fef2f2] cursor-pointer disabled:opacity-50"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmText={confirmState?.confirmText}
        variant={confirmState?.variant}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          const fn = confirmState?.onConfirm;
          setConfirmState(null);
          if (fn) await fn();
        }}
      />

      {emailModalLink && (
        <SendPolicyEmailModal
          key={emailModalLink.token}
          open={Boolean(emailModalLink)}
          link={emailModalLink}
          onClose={() => setEmailModalLink(null)}
        />
      )}
    </div>
  );
}
