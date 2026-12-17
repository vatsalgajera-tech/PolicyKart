"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");

  const [platformChargeRate, setPlatformChargeRate] = useState("5");
  const [gstRate, setGstRate] = useState("18");
  const [tdsRate, setTdsRate] = useState("5");
  const [registrationFee, setRegistrationFee] = useState("1500");
  const [editingSettings, setEditingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState("");
  const [settingsErr, setSettingsErr] = useState("");

  useEffect(() => {
    fetch("/api/v1/admin/profile")
      .then((r) => r.json())
      .then((d) => {
        if (d.profile) {
          setProfile(d.profile);
          setName(d.profile.name || "");
          setMobile(d.profile.mobile || "");
          setEmail(d.profile.email || "");
        }
        if (d.settings) {
          setPlatformChargeRate(String(d.settings.platform_charge_rate ?? 5));
          setGstRate(String(d.settings.gst_rate ?? 18));
          setTdsRate(String(d.settings.tds_rate ?? 5));
          setRegistrationFee(String(d.settings.registration_fee ?? 1500));
        }
      });
  }, []);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setProfileMsg("");
    setProfileErr("");
    const res = await fetch("/api/v1/admin/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, mobile, email }),
    });
    const data = await res.json();
    if (!res.ok) {
      setProfileErr(data.message || "Update failed.");
      return;
    }
    setProfileMsg("Profile updated.");
    setEditing(false);
    router.refresh();
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPwMsg("");
    setPwErr("");
    if (newPassword !== confirmPassword) {
      setPwErr("New password and confirm password do not match.");
      return;
    }
    const res = await fetch("/api/v1/admin/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "change_password", currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setPwErr(data.message || "Failed to change password.");
      return;
    }
    setPwMsg("Password updated successfully.");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    setSettingsMsg("");
    setSettingsErr("");
    const res = await fetch("/api/v1/admin/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_settings",
        platform_charge_rate: platformChargeRate,
        gst_rate: gstRate,
        tds_rate: tdsRate,
        registration_fee: registrationFee,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setSettingsErr(data.message || "Failed to update settings.");
      return;
    }
    setSettingsMsg("Platform settings saved.");
    setEditingSettings(false);
  }

  return (

    <div className="max-w-[1520px] mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0f172a]">Profile &amp; Settings</h1>
        <p className="text-xs text-[#64748b] mt-1">
          Manage your admin account details, password, and platform-wide commission &amp; fee rates.
        </p>
      </div>
      <div className="max-w-[1520px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left Card: Personal Profile */}
        <div className="pk-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold text-[#0f172a]">Personal Profile</h2>
            {!editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="pk-btn pk-btn-sm pk-btn-outline-primary cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
                </svg>
                <span>Edit Profile</span>
              </button>
            )}
          </div>

          <form onSubmit={handleSaveProfile} className="flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  Full Name
                </label>
                <input
                  className={`pk-input w-full ${!editing ? "bg-[#f1f5f9] text-[#334155]" : "bg-white"}`}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  readOnly={!editing}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  Mobile
                </label>
                <input
                  className={`pk-input w-full ${!editing ? "bg-[#f1f5f9] text-[#334155]" : "bg-white"}`}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  readOnly={!editing}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  className={`pk-input w-full ${!editing ? "bg-[#f1f5f9] text-[#334155]" : "bg-white"}`}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  readOnly={!editing}
                  required
                />
              </div>

              {profileErr && (
                <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2 text-xs">
                  {profileErr}
                </div>
              )}
              {profileMsg && (
                <div className="bg-[#d1fae5] border border-[#a7f3d0] text-[#065f46] rounded-[9px] px-3 py-2 text-xs">
                  {profileMsg}
                </div>
              )}

              {editing && (
                <div className="flex items-center gap-2 pt-1">
                  <button type="submit" className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer">
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="pk-btn border border-[#cbd5e1] bg-white text-[#475569] px-4 py-2 text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </form>
        </div>

        {/* Right Card: Change Password */}
        <div className="pk-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold text-[#0f172a]">Change Password</h2>
            <button
              type="submit"
              form="change-password-form"
              className="pk-btn pk-btn-sm pk-btn-outline-primary cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
              </svg>
              <span>Change Password</span>
            </button>
          </div>

          <form id="change-password-form" onSubmit={handleChangePassword} className="flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  Current Password
                </label>
                <input
                  type="password"
                  className="pk-input w-full bg-white"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  New Password
                </label>
                <input
                  type="password"
                  className="pk-input w-full bg-white"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  Confirm Password
                </label>
                <input
                  type="password"
                  className="pk-input w-full bg-white"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              {pwErr && (
                <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2 text-xs">
                  {pwErr}
                </div>
              )}
              {pwMsg && (
                <div className="bg-[#d1fae5] border border-[#a7f3d0] text-[#065f46] rounded-[9px] px-3 py-2 text-xs">
                  {pwMsg}
                </div>
              )}

            </div>

          </form>
        </div>
      </div>

      <div className="max-w-[1520px] mx-auto space-y- mt-8">
        <h1 className="text-xl font-bold">Account Management</h1>
        {/* Platform Settings Card */}
        <div className="pk-card p-6 mt-4">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-[#0f172a]">Platform Settings &amp; Rates</h2>
              <p className="text-xs text-[#64748b] mt-0.5">
                Configure site-wide commission deductions and agent onboarding fee.
              </p>
            </div>
            {!editingSettings && (
              <button
                type="button"
                onClick={() => setEditingSettings(true)}
                className="pk-btn pk-btn-sm pk-btn-outline-primary cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
                </svg>
                <span>Edit Settings</span>
              </button>
            )}
          </div>

          <form id="platform-settings-form" onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  Platform Charge (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  className={`pk-input w-full ${!editingSettings ? "bg-[#f1f5f9] text-[#334155]" : "bg-white"}`}
                  value={platformChargeRate}
                  onChange={(e) => setPlatformChargeRate(e.target.value)}
                  readOnly={!editingSettings}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  GST Rate (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  className={`pk-input w-full ${!editingSettings ? "bg-[#f1f5f9] text-[#334155]" : "bg-white"}`}
                  value={gstRate}
                  onChange={(e) => setGstRate(e.target.value)}
                  readOnly={!editingSettings}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  TDS Rate (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  className={`pk-input w-full ${!editingSettings ? "bg-[#f1f5f9] text-[#334155]" : "bg-white"}`}
                  value={tdsRate}
                  onChange={(e) => setTdsRate(e.target.value)}
                  readOnly={!editingSettings}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  Agent Registration Fee (₹)
                </label>
                <input
                  type="number"
                  step="1"
                  className={`pk-input w-full ${!editingSettings ? "bg-[#f1f5f9] text-[#334155]" : "bg-white"}`}
                  value={registrationFee}
                  onChange={(e) => setRegistrationFee(e.target.value)}
                  readOnly={!editingSettings}
                  required
                />
              </div>
            </div>

            {settingsErr && (
              <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2 text-xs">
                {settingsErr}
              </div>
            )}
            {settingsMsg && (
              <div className="bg-[#d1fae5] border border-[#a7f3d0] text-[#065f46] rounded-[9px] px-3 py-2 text-xs">
                {settingsMsg}
              </div>
            )}

            {editingSettings && (
              <div className="flex items-center gap-2 pt-1">
                <button type="submit" className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer">
                  Save Settings
                </button>
                <button
                  type="button"
                  onClick={() => setEditingSettings(false)}
                  className="pk-btn border border-[#cbd5e1] bg-white text-[#475569] px-4 py-2 text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
