"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import NavActions from "./NavActions";

// ─── Types ────────────────────────────────────────────────────────────────────
type Tab = "profile" | "preferences" | "ai" | "notifications" | "security" | "integrations" | "billing";

const TABS: { id: Tab; label: string }[] = [
  { id: "profile", label: "Profile" },
  { id: "preferences", label: "Preferences" },
  { id: "ai", label: "AI Assistant" },
  { id: "notifications", label: "Notifications" },
  { id: "security", label: "Security" },
  { id: "integrations", label: "Integrations" },
  { id: "billing", label: "Billing" },
];

const SIDEBAR_LINKS = [
  { id: "preferences" as Tab, label: "Preferences", desc: "Customize your experience", icon: <svg style={{ width: 16, height: 16 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 010 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.02-.397-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.991a7.48 7.48 0 010-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.28z M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg> },
  { id: "ai" as Tab, label: "AI Assistant", desc: "Manage AI writing style", icon: <svg style={{ width: 16, height: 16 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg> },
  { id: "notifications" as Tab, label: "Notifications", desc: "Control what you're notified about", icon: <svg style={{ width: 16, height: 16 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" /></svg> },
  { id: "security" as Tab, label: "Security", desc: "Password and 2FA", icon: <svg style={{ width: 16, height: 16 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" /></svg> },
  { id: "integrations" as Tab, label: "Integrations", desc: "Connect your favorite tools", icon: <svg style={{ width: 16, height: 16 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 16.875h3.375m0 0h3.375m-3.375 0V13.5m0 3.375v3.375M6 10.5h2.25a2.25 2.25 0 002.25-2.25V6a2.25 2.25 0 00-2.25-2.25H6A2.25 2.25 0 003.75 6v2.25A2.25 2.25 0 006 10.5zm0 9.75h2.25A2.25 2.25 0 0010.5 18v-2.25a2.25 2.25 0 00-2.25-2.25H6a2.25 2.25 0 00-2.25 2.25V18A2.25 2.25 0 006 20.25zm9.75-9.75H18a2.25 2.25 0 002.25-2.25V6A2.25 2.25 0 0018 3.75h-2.25A2.25 2.25 0 0013.5 6v2.25a2.25 2.25 0 002.25 2.25z" /></svg> },
  { id: "billing" as Tab, label: "Billing", desc: "Manage subscription and invoices", icon: <svg style={{ width: 16, height: 16 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" /></svg> },
];

const inputStyle: React.CSSProperties = {
  width: "100%", height: 44, padding: "0 14px", borderRadius: 10,
  border: "1px solid #E2E8F0", background: "white", fontSize: 14,
  color: "#0F172A", outline: "none", boxSizing: "border-box",
};

const labelStyle: React.CSSProperties = {
  display: "block", fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 6,
};

export default function SettingsForm() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<Tab>("profile");

  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [teamName, setTeamName] = useState("");
  const [memberSince, setMemberSince] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [emailStyleExample, setEmailStyleExample] = useState("");
  const [whatsappStyleExample, setWhatsappStyleExample] = useState("");
  const [savingStyle, setSavingStyle] = useState(false);
  const [styleMessage, setStyleMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [passwordMessage, setPasswordMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [viewingEmail, setViewingEmail] = useState(false);
  const [viewingWhatsapp, setViewingWhatsapp] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      setUserId(user.id);
      setEmail(user.email ?? "");
      const created = new Date(user.created_at);
      setMemberSince(created.toLocaleDateString("en-IE", { day: "numeric", month: "long", year: "numeric" }));
      const { data: profile } = await supabase
        .from("profiles")
        .select("name, avatar_url, email_style_example, whatsapp_style_example, team_name")
        .eq("id", user.id)
        .single();
      setName(profile?.name ?? user.user_metadata?.name ?? "");
      setAvatarUrl(profile?.avatar_url ?? null);
      setEmailStyleExample(profile?.email_style_example ?? "");
      setWhatsappStyleExample(profile?.whatsapp_style_example ?? "");
      setTeamName(profile?.team_name ?? "");
      setLoading(false);
    }
    load();
  }, []);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  async function saveProfile() {
    if (!userId) return;
    if (!name.trim()) { setProfileMessage({ type: "error", text: "Name can't be empty." }); return; }
    setSavingProfile(true);
    setProfileMessage(null);
    const supabase = createSupabaseBrowserClient();
    let newAvatarUrl = avatarUrl;
    if (avatarFile) {
      const ext = avatarFile.name.split(".").pop();
      const path = `${userId}/avatar.${ext}`;
      const { error: uploadError } = await supabase.storage.from("avatars").upload(path, avatarFile, { upsert: true });
      if (uploadError) { setProfileMessage({ type: "error", text: "Failed to upload photo." }); setSavingProfile(false); return; }
      const { data: { publicUrl } } = supabase.storage.from("avatars").getPublicUrl(path);
      newAvatarUrl = publicUrl;
    }
    const { error } = await supabase.from("profiles").update({ name: name.trim(), avatar_url: newAvatarUrl, team_name: teamName.trim() || null }).eq("id", userId);
    await supabase.auth.updateUser({ data: { name: name.trim() } });
    setSavingProfile(false);
    if (error) { setProfileMessage({ type: "error", text: "Failed to save changes." }); return; }
    setAvatarUrl(newAvatarUrl);
    setAvatarFile(null);
    setAvatarPreview(null);
    setProfileMessage({ type: "success", text: "Profile updated successfully." });
    router.refresh();
  }

  async function saveStyle() {
    if (!userId) return;
    setSavingStyle(true);
    setStyleMessage(null);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.from("profiles").update({
      email_style_example: emailStyleExample.trim() || null,
      whatsapp_style_example: whatsappStyleExample.trim() || null,
    }).eq("id", userId);
    setSavingStyle(false);
    setStyleMessage(error
      ? { type: "error", text: "Failed to save style examples." }
      : { type: "success", text: "Writing style saved." }
    );
  }

  async function savePassword() {
    if (!currentPassword) { setPasswordMessage({ type: "error", text: "Please enter your current password." }); return; }
    if (newPassword.length < 8) { setPasswordMessage({ type: "error", text: "Password must be at least 8 characters." }); return; }
    if (!/[A-Z]/.test(newPassword)) { setPasswordMessage({ type: "error", text: "Password must contain at least one uppercase letter." }); return; }
    if (!/[0-9]/.test(newPassword)) { setPasswordMessage({ type: "error", text: "Password must contain at least one number." }); return; }
    if (newPassword !== confirmPassword) { setPasswordMessage({ type: "error", text: "Passwords don't match." }); return; }
    if (newPassword === currentPassword) { setPasswordMessage({ type: "error", text: "New password must be different from current." }); return; }
    setSavingPassword(true);
    setPasswordMessage(null);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordMessage({ type: "error", text: data.error ?? "Failed to update password." });
      } else {
        setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
        setPasswordMessage({ type: "success", text: "Password updated successfully." });
      }
    } catch {
      setPasswordMessage({ type: "error", text: "Network error. Please try again." });
    }
    setSavingPassword(false);
  }

  const displayAvatar = avatarPreview ?? avatarUrl;
  const initials = name.split(" ").filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase() || "?";

  if (loading) {
    return <div style={{ padding: 40, color: "#94A3B8", fontSize: 14 }}>Loading...</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      {/* ── Page header ── */}
      <div style={{ padding: "12px 40px 0", borderBottom: "1px solid #E2E8F0", background: "white" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 2 }}>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: "#0F172A", margin: 0, letterSpacing: "-0.01em" }}>Settings</h1>
            <p style={{ fontSize: 12, color: "#64748B", margin: "2px 0 0" }}>Manage your account, preferences and AI settings.</p>
          </div>
          <NavActions />
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 0, marginTop: 8 }}>
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                height: 40, padding: "0 16px", border: "none", background: "transparent",
                fontSize: 13, fontWeight: activeTab === tab.id ? 600 : 500,
                color: activeTab === tab.id ? "#10B981" : "#64748B",
                borderBottom: activeTab === tab.id ? "2px solid #10B981" : "2px solid transparent",
                cursor: "pointer", transition: "all 150ms ease", marginBottom: -1,
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── AI Assistant Tab (full width) ── */}
      {activeTab === "ai" && (
        <div style={{ flex: 1, overflow: "hidden", padding: "12px 32px 12px" }}>
          <AIAssistantTab
            userId={userId}
            emailStyleExample={emailStyleExample} setEmailStyleExample={setEmailStyleExample}
            whatsappStyleExample={whatsappStyleExample} setWhatsappStyleExample={setWhatsappStyleExample}
            saveStyle={saveStyle} savingStyle={savingStyle} styleMessage={styleMessage}
          />
        </div>
      )}

      {/* ── Notifications Tab (full width) ── */}
      {activeTab === "notifications" && (
        <div style={{ flex: 1, overflow: "hidden", padding: "12px 32px 12px" }}>
          <NotificationsTab userId={userId} />
        </div>
      )}

      {/* ── Integrations Tab (full width) ── */}
      {activeTab === "integrations" && (
        <div style={{ flex: 1, overflow: "hidden", padding: "12px 32px 12px" }}>
          <IntegrationsTab />
        </div>
      )}

      {/* ── Content (all other tabs) ── */}
      {activeTab !== "ai" && activeTab !== "notifications" && activeTab !== "integrations" && <div style={{ display: "flex", gap: 20, padding: "16px 40px 16px", alignItems: "flex-start", flex: 1, overflow: "hidden" }}>

        {/* ── Main content ── */}
        <div style={{ flex: 6, minWidth: 0, display: "flex", flexDirection: "column", gap: 12, overflowY: "auto", height: "100%" }}>

          {/* PROFILE TAB */}
          {(activeTab === "profile") && (
            <>
              {/* Profile section */}
              <div style={{ background: "white", borderRadius: 16, border: "1px solid #E2E8F0", padding: "18px 24px", boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: "#0F172A", margin: "0 0 4px" }}>Profile</h2>
                <p style={{ fontSize: 13, color: "#64748B", margin: "0 0 14px" }}>Update your personal information and profile picture.</p>

                {/* 3-column: avatar | inputs | info card */}
                <div style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>

                  {/* Avatar */}
                  <div style={{ position: "relative", flexShrink: 0 }}>
                    <div onClick={() => fileInputRef.current?.click()} style={{ width: 90, height: 90, borderRadius: "50%", overflow: "hidden", cursor: "pointer", background: "#ECFDF5", border: "3px solid #E2E8F0" }}>
                      {displayAvatar
                        ? <img src={displayAvatar} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 700, color: "#10B981" }}>{initials}</div>
                      }
                    </div>
                    <button onClick={() => fileInputRef.current?.click()} style={{ position: "absolute", bottom: 2, right: 2, width: 22, height: 22, borderRadius: "50%", background: "#0F172A", border: "2px solid white", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                      <svg style={{ width: 10, height: 10, color: "white" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" /><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" /></svg>
                    </button>
                    <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} style={{ display: "none" }} />
                  </div>

                  {/* Inputs */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <div>
                        <label style={labelStyle}>Full name</label>
                        <input value={name} onChange={e => setName(e.target.value)} style={{ ...inputStyle, maxWidth: 320 }} placeholder="Your name" />
                      </div>
                      <div>
                        <label style={labelStyle}>Team / Agency name</label>
                        <input value={teamName} onChange={e => setTeamName(e.target.value)} style={{ ...inputStyle, maxWidth: 320 }} placeholder="e.g. de Vries Makelaars" />
                        <p style={{ fontSize: 11, color: "#94A3B8", marginTop: 4 }}>Used as the Team page heading and shown in the sidebar under the logo.</p>
                      </div>
                      <div>
                        <label style={labelStyle}>Email address</label>
                        <input value={email} disabled style={{ ...inputStyle, maxWidth: 320, background: "#F8FAFC", color: "#94A3B8", cursor: "not-allowed" }} />
                      </div>
                    </div>
                  </div>

                  {/* Info card */}
                  <div style={{ width: 220, flexShrink: 0, background: "#F8FAFC", borderRadius: 12, border: "1px solid #E2E8F0", padding: "14px 16px", display: "flex", flexDirection: "column", gap: 12 }}>
                    <InfoRow icon={<svg style={{ width: 14, height: 14, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0V11.25A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>} label="Member since" value={memberSince || "—"} />
                    <InfoRow icon={<svg style={{ width: 14, height: 14, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>} label="Role" value="Agent" />
                    <InfoRow icon={<svg style={{ width: 14, height: 14, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>} label="Time zone" value="(GMT+02:00) Amsterdam" />
                  </div>
                </div>

                {/* Save Changes — below the full row */}
                {profileMessage && <p style={{ fontSize: 13, marginTop: 12, color: profileMessage.type === "success" ? "#16A34A" : "#DC2626" }}>{profileMessage.text}</p>}
                <button onClick={saveProfile} disabled={savingProfile} style={{ marginTop: 14, height: 36, padding: "0 16px", borderRadius: 10, background: "#10B981", color: "white", fontSize: 13, fontWeight: 600, border: "none", cursor: savingProfile ? "not-allowed" : "pointer", opacity: savingProfile ? 0.7 : 1 }}>
                  {savingProfile ? "Saving..." : "Save Changes"}
                </button>
              </div>

              {/* AI Writing Style */}
              <div style={{ background: "white", borderRadius: 16, border: "1px solid #E2E8F0", padding: "18px 24px", boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                  <h2 style={{ fontSize: 18, fontWeight: 700, color: "#0F172A", margin: 0 }}>AI Writing Style</h2>
                  <span style={{ fontSize: 11, fontWeight: 700, background: "#ECFDF5", color: "#10B981", padding: "2px 8px", borderRadius: 999 }}>Beta</span>
                </div>
                <p style={{ fontSize: 13, color: "#64748B", margin: "0 0 14px", lineHeight: 1.5, maxWidth: 540 }}>
                  Paste one example message you&apos;re happy with per channel. The AI will study your tone, length, sign-off, and personality and match it every time it generates a message for you.
                </p>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                  {/* Email card */}
                  <div style={{ border: "1px solid #E2E8F0", borderRadius: 12, padding: "14px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                      <svg style={{ width: 16, height: 16, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg>
                      <span style={{ fontSize: 14, fontWeight: 600, color: "#0F172A" }}>Email example</span>
                    </div>
                    <p style={{ fontSize: 12, color: "#94A3B8", margin: "0 0 10px", lineHeight: 1.5 }}>
                      A follow-up email you&apos;ve written — your tone, how you open and close, paragraph length, sign-off.
                    </p>
                    {viewingEmail ? (
                      <textarea
                        value={emailStyleExample}
                        onChange={e => setEmailStyleExample(e.target.value)}
                        rows={6}
                        placeholder={"Hi [Name],\n\nI hope you're doing well..."}
                        style={{ width: "100%", border: "1px solid #E2E8F0", borderRadius: 8, padding: "10px 12px", fontSize: 13, color: "#0F172A", resize: "none", outline: "none", boxSizing: "border-box" }}
                      />
                    ) : (
                      <button
                        onClick={() => setViewingEmail(true)}
                        style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#10B981", background: "none", border: "none", cursor: "pointer", padding: 0 }}
                      >
                        {emailStyleExample ? "Edit example" : "Add example"}
                        <svg style={{ width: 12, height: 12 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" /></svg>
                      </button>
                    )}
                  </div>

                  {/* WhatsApp card */}
                  <div style={{ border: "1px solid #E2E8F0", borderRadius: 12, padding: "14px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                      <svg style={{ width: 16, height: 16, fill: "#25D366" }} viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.117.553 4.103 1.522 5.83L0 24l6.335-1.652A11.954 11.954 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.885 0-3.659-.51-5.19-1.404l-.372-.22-3.762.98.998-3.662-.242-.383A9.956 9.956 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/></svg>
                      <span style={{ fontSize: 14, fontWeight: 600, color: "#0F172A" }}>WhatsApp example</span>
                    </div>
                    <p style={{ fontSize: 12, color: "#94A3B8", margin: "0 0 10px", lineHeight: 1.5 }}>
                      A short WhatsApp message you&apos;ve sent — casual tone, emoji usage, how you sign off.
                    </p>
                    {viewingWhatsapp ? (
                      <textarea
                        value={whatsappStyleExample}
                        onChange={e => setWhatsappStyleExample(e.target.value)}
                        rows={6}
                        placeholder={"Hey [Name]! 👋 Just checking in..."}
                        style={{ width: "100%", border: "1px solid #E2E8F0", borderRadius: 8, padding: "10px 12px", fontSize: 13, color: "#0F172A", resize: "none", outline: "none", boxSizing: "border-box" }}
                      />
                    ) : (
                      <button
                        onClick={() => setViewingWhatsapp(true)}
                        style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#10B981", background: "none", border: "none", cursor: "pointer", padding: 0 }}
                      >
                        {whatsappStyleExample ? "Edit example" : "Add example"}
                        <svg style={{ width: 12, height: 12 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" /></svg>
                      </button>
                    )}
                  </div>
                </div>

                {styleMessage && (
                  <p style={{ fontSize: 13, marginBottom: 12, color: styleMessage.type === "success" ? "#16A34A" : "#DC2626" }}>{styleMessage.text}</p>
                )}

                <button
                  onClick={saveStyle}
                  disabled={savingStyle}
                  style={{ height: 38, padding: "0 18px", borderRadius: 10, background: "white", color: "#10B981", fontSize: 13, fontWeight: 600, border: "1.5px solid #10B981", cursor: savingStyle ? "not-allowed" : "pointer", opacity: savingStyle ? 0.7 : 1 }}
                >
                  {savingStyle ? "Saving..." : "Update writing style"}
                </button>
              </div>
            </>
          )}

          {/* PREFERENCES TAB */}
          {activeTab === "preferences" && <SmartFeatures />}

          {/* AI ASSISTANT TAB — rendered via outer bypass */}

          {/* SECURITY TAB */}
          {activeTab === "security" && (
            <div style={{ background: "white", borderRadius: 16, border: "1px solid #E2E8F0", padding: "18px 24px", boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: "#0F172A", margin: "0 0 4px" }}>Security</h2>
              <p style={{ fontSize: 14, color: "#64748B", margin: "0 0 24px" }}>Change the password used to sign in.</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 400 }}>
                <div>
                  <label style={labelStyle}>Current Password</label>
                  <input type="password" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="••••••••" style={inputStyle} />
                </div>
                <div style={{ borderTop: "1px solid #F1F5F9", paddingTop: 16 }}>
                  <label style={labelStyle}>New Password</label>
                  <input type="password" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Min 8 chars, 1 uppercase, 1 number" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Confirm New Password</label>
                  <input type="password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="••••••••" style={inputStyle} />
                </div>
              </div>
              {passwordMessage && <p style={{ fontSize: 13, marginTop: 12, color: passwordMessage.type === "success" ? "#16A34A" : "#DC2626" }}>{passwordMessage.text}</p>}
              <button onClick={savePassword} disabled={savingPassword} style={{ marginTop: 20, height: 40, padding: "0 20px", borderRadius: 10, background: "#0F172A", color: "white", fontSize: 14, fontWeight: 600, border: "none", cursor: savingPassword ? "not-allowed" : "pointer", opacity: savingPassword ? 0.7 : 1 }}>
                {savingPassword ? "Updating..." : "Update Password"}
              </button>
            </div>
          )}

          {/* OTHER TABS — coming soon */}
          {activeTab === "billing" && (
            <div style={{ background: "white", borderRadius: 16, border: "1px solid #E2E8F0", padding: "60px 32px", textAlign: "center", boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}>
              <div style={{ width: 48, height: 48, borderRadius: 14, background: "#F1F5F9", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
                <svg style={{ width: 22, height: 22, color: "#94A3B8" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437l1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008z" /></svg>
              </div>
              <p style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: "0 0 6px" }}>Coming soon</p>
              <p style={{ fontSize: 14, color: "#64748B", margin: 0 }}>This section is currently being built.</p>
            </div>
          )}
        </div>

        {/* ── Right sidebar ── */}
        <div style={{ flex: 4, minWidth: 0, display: "flex", flexDirection: "column", gap: 12, overflowY: "auto", height: "100%" }}>

          {/* Account & preferences quick links */}
          <div style={{ background: "white", borderRadius: 16, border: "1px solid #E2E8F0", overflow: "hidden", boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}>
            <div style={{ padding: "14px 16px 10px" }}>
              <p style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", margin: "0 0 2px" }}>Account &amp; preferences</p>
              <p style={{ fontSize: 12, color: "#94A3B8", margin: 0 }}>Quick links to manage your account.</p>
            </div>
            <div>
              {SIDEBAR_LINKS.map((link, i) => (
                <button
                  key={link.id}
                  onClick={() => setActiveTab(link.id)}
                  style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "9px 16px", border: "none", borderTop: i === 0 ? "1px solid #F1F5F9" : "none", borderBottom: "1px solid #F1F5F9", background: activeTab === link.id ? "#F0FDF9" : "white", cursor: "pointer", textAlign: "left", transition: "background 150ms" }}
                  onMouseEnter={e => { if (activeTab !== link.id) (e.currentTarget as HTMLElement).style.background = "#F8FAFC"; }}
                  onMouseLeave={e => { if (activeTab !== link.id) (e.currentTarget as HTMLElement).style.background = "white"; }}
                >
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: activeTab === link.id ? "#ECFDF5" : "#F8FAFC", display: "flex", alignItems: "center", justifyContent: "center", color: activeTab === link.id ? "#10B981" : "#64748B", flexShrink: 0 }}>
                    {link.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 13, fontWeight: 600, color: activeTab === link.id ? "#10B981" : "#0F172A", margin: 0 }}>{link.label}</p>
                    <p style={{ fontSize: 11, color: "#94A3B8", margin: "1px 0 0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{link.desc}</p>
                  </div>
                  <svg style={{ width: 14, height: 14, color: "#CBD5E1", flexShrink: 0 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
                </button>
              ))}
            </div>
          </div>

          {/* AI Assistant preview */}
          <div style={{ background: "white", borderRadius: 16, border: "1px solid #E2E8F0", padding: "14px 16px", boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
              <svg style={{ width: 14, height: 14, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
              <span style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>AI Assistant preview</span>
            </div>
            <p style={{ fontSize: 13, color: "#10B981", lineHeight: 1.6, margin: "0 0 14px" }}>
              Based on your writing style, Chipsen AI will generate messages that sound like you.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
              {["Matches your tone and personality", "Adapts to the channel", "Keeps your signature and sign-off", "Saves you hours every week"].map(item => (
                <div key={item} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 18, height: 18, borderRadius: "50%", background: "#10B981", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <svg style={{ width: 10, height: 10, color: "white" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  </div>
                  <span style={{ fontSize: 13, color: "#475569" }}>{item}</span>
                </div>
              ))}
            </div>
            <button
              onClick={() => setActiveTab("ai")}
              style={{ width: "100%", height: 38, borderRadius: 10, border: "1px solid #E2E8F0", background: "white", color: "#0F172A", fontSize: 13, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
            >
              <svg style={{ width: 13, height: 13, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
              Test AI Assistant
            </button>
          </div>
        </div>
      </div>
      }{/* end activeTab !== "ai" */}
    </div>
  );
}

// ─── AIAssistantTab ────────────────────────────────────────────────────────────
function AIAssistantTab({
  userId,
  emailStyleExample, setEmailStyleExample,
  whatsappStyleExample, setWhatsappStyleExample,
  saveStyle, savingStyle, styleMessage,
}: {
  userId: string | null;
  emailStyleExample: string; setEmailStyleExample: (v: string) => void;
  whatsappStyleExample: string; setWhatsappStyleExample: (v: string) => void;
  saveStyle: () => void; savingStyle: boolean;
  styleMessage: { type: "success" | "error"; text: string } | null;
}) {
  const [smsExample, setSmsExample] = useState("");
  const [editingChannel, setEditingChannel] = useState<"email" | "whatsapp" | "sms" | null>(null);
  const [previewTab, setPreviewTab] = useState<"email" | "whatsapp" | "sms">("email");
  const [savingPersonality, setSavingPersonality] = useState(false);
  const [personalitySaved, setPersonalitySaved] = useState(false);
  const [personality, setPersonality] = useState({
    communicationStyle: 75, messageLength: 50, emojiUsage: 25, salesStyle: 30, urgency: 40,
  });

  // Load personality from Supabase on mount
  useEffect(() => {
    if (!userId) return;
    const supabase = createSupabaseBrowserClient();
    supabase.from("profiles").select("ai_personality").eq("id", userId).single().then(({ data }) => {
      if (data?.ai_personality) setPersonality(data.ai_personality);
    });
  }, [userId]);

  const [automation, setAutomation] = useState({
    followupEmail: true, whatsappMissedCall: true, summarizeLeads: true, summarizeInbox: true,
    suggestBestAction: true, suggestFollowupTime: true, propertyDescriptions: true, socialMediaCaptions: false,
  });

  // Load automation prefs from Supabase
  useEffect(() => {
    if (!userId) return;
    const supabase = createSupabaseBrowserClient();
    supabase.from("profiles").select("ai_automation").eq("id", userId).single().then(({ data }) => {
      if (data?.ai_automation) setAutomation(prev => ({ ...prev, ...data.ai_automation }));
    });
  }, [userId]);

  const card: React.CSSProperties = { background: "white", borderRadius: 12, border: "1px solid #E2E8F0", boxShadow: "0 1px 3px rgba(15,23,42,.06)" };

  const previewText = {
    email: emailStyleExample
      ? emailStyleExample.slice(0, 200)
      : "Hi Pietheyn,\n\nThanks again for viewing Noorseweg 21 today.\nI really enjoyed showing you around.\n\nIf you have any questions, feel free to reach out anytime.\n\nKind regards,\nPiet",
    whatsapp: whatsappStyleExample
      ? whatsappStyleExample.slice(0, 150)
      : "Hey Pietheyn! 👋 Thanks for coming by today!\n\nLet me know if you want another viewing. Talk soon!\nPiet",
    sms: smsExample || "Hi Pietheyn, thanks for your interest in Noorseweg 21. Let me know if you want to schedule a viewing. – Piet",
  };

  const AUTOMATION_ITEMS = [
    { key: "followupEmail",        label: "Generate follow-up email after viewing" },
    { key: "whatsappMissedCall",   label: "Generate WhatsApp after missed call" },
    { key: "summarizeLeads",       label: "Summarize new leads" },
    { key: "summarizeInbox",       label: "Summarize inbox every morning" },
    { key: "suggestBestAction",    label: "Suggest next best action" },
    { key: "suggestFollowupTime",  label: "Suggest best follow-up time" },
    { key: "propertyDescriptions", label: "Generate property descriptions" },
    { key: "socialMediaCaptions",  label: "Generate social media captions" },
  ] as const;

  const PERSONALITY_SLIDERS = [
    { key: "communicationStyle", label: "Communication style", left: "Formal",       right: "Friendly" },
    { key: "messageLength",      label: "Message length",      left: "Short",        right: "Long" },
    { key: "emojiUsage",         label: "Emoji usage",         left: "Never",        right: "Often" },
    { key: "salesStyle",         label: "Sales style",         left: "Low pressure", right: "High pressure" },
    { key: "urgency",            label: "Urgency",             left: "Relaxed",      right: "Urgent" },
  ] as const;


  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, height: "100%", overflow: "hidden" }}>

      {/* ── LEFT COLUMN ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10, overflowY: "auto", height: "100%" }}>

        {/* 1. Writing Style */}
        <div style={{ ...card, padding: "20px 24px", flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#94A3B8" }}>1</span>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: 0 }}>Writing Style</h3>
          </div>
          <p style={{ fontSize: 12, color: "#64748B", margin: "0 0 10px" }}>Teach Chipsen AI how you like to communicate.</p>

          <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1, minHeight: 0 }}>
            {([
              { key: "email", label: "Email style", desc: "A follow-up email you've written.", value: emailStyleExample, setValue: setEmailStyleExample,
                icon: <svg style={{ width: 15, height: 15, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg> },
              { key: "whatsapp", label: "WhatsApp style", desc: "A WhatsApp message you've sent.", value: whatsappStyleExample, setValue: setWhatsappStyleExample,
                icon: <svg style={{ width: 15, height: 15, fill: "#25D366" }} viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.117.553 4.103 1.522 5.83L0 24l6.335-1.652A11.954 11.954 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.885 0-3.659-.51-5.19-1.404l-.372-.22-3.762.98.998-3.662-.242-.383A9.956 9.956 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/></svg> },
              { key: "sms", label: "SMS style", desc: "A short SMS message you've sent.", value: smsExample, setValue: setSmsExample,
                icon: <svg style={{ width: 15, height: 15, color: "#3B82F6" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" /></svg> },
            ] as any[]).map(ch => (
              <div key={ch.key} style={{ border: "1px solid #E2E8F0", borderRadius: 10, overflow: "hidden", flex: 1, display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderBottom: "1px solid #F1F5F9" }}>
                  {ch.icon}
                  <span style={{ fontSize: 13, fontWeight: 600, color: "#0F172A", flex: 1 }}>{ch.label}</span>
                  <span style={{ fontSize: 12, color: "#94A3B8" }}>{ch.desc}</span>
                </div>
                {editingChannel === ch.key ? (
                  <div style={{ padding: "10px 16px" }}>
                    <textarea
                      autoFocus
                      value={ch.value}
                      onChange={e => ch.setValue(e.target.value)}
                      rows={4}
                      style={{ width: "100%", border: "none", outline: "none", resize: "none", fontSize: 13, color: "#0F172A", fontFamily: "inherit", lineHeight: 1.6, background: "transparent", boxSizing: "border-box" }}
                      placeholder={`Paste a ${ch.label.toLowerCase()} example here...`}
                    />
                    <div style={{ display: "flex", gap: 8, paddingTop: 8, borderTop: "1px solid #F1F5F9" }}>
                      <button onClick={() => { saveStyle(); setEditingChannel(null); }} style={{ height: 30, padding: "0 12px", borderRadius: 8, border: "none", background: "#10B981", color: "white", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Save</button>
                      <button onClick={() => setEditingChannel(null)} style={{ height: 30, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", background: "white", color: "#475569", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 0 }}>
                    <div style={{ flex: 1, padding: "6px 12px", fontSize: 12, color: "#475569", lineHeight: 1.5, whiteSpace: "pre-wrap", overflow: "hidden" }}>
                      {ch.value || <span style={{ color: "#CBD5E1", fontStyle: "italic" }}>No example added yet</span>}
                    </div>
                    <button
                      onClick={() => setEditingChannel(ch.key as any)}
                      style={{ margin: "10px 12px 0 0", height: 28, padding: "0 10px", borderRadius: 7, border: "1px solid #10B981", background: "white", color: "#10B981", fontSize: 11, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0 }}
                    >
                      Update example
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {styleMessage && <p style={{ fontSize: 12, marginTop: 10, color: styleMessage.type === "success" ? "#16A34A" : "#DC2626" }}>{styleMessage.text}</p>}
        </div>

        {/* 2. Automation Preferences */}
        <div style={{ ...card, padding: "12px 16px" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#94A3B8" }}>2</span>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: 0 }}>Automation Preferences</h3>
          </div>
          <p style={{ fontSize: 12, color: "#64748B", margin: "0 0 8px" }}>Choose what Chipsen AI should help you with automatically.</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 12px" }}>
            {AUTOMATION_ITEMS.map(item => (
              <div key={item.key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <span style={{ fontSize: 12, color: "#475569", lineHeight: 1.4 }}>{item.label}</span>
                <MiniToggle enabled={automation[item.key]} onChange={() => setAutomation(p => ({ ...p, [item.key]: !p[item.key] }))} />
              </div>
            ))}
          </div>
        </div>

        {/* Save button */}
        <button
          onClick={async () => {
            // Save writing style examples
            saveStyle();
            // Save personality settings
            if (!userId) return;
            setSavingPersonality(true);
            const supabase = createSupabaseBrowserClient();
            await supabase.from("profiles").update({ ai_personality: personality, ai_automation: automation }).eq("id", userId);
            setSavingPersonality(false);
            setPersonalitySaved(true);
            setTimeout(() => setPersonalitySaved(false), 3000);
          }}
          disabled={savingStyle || savingPersonality}
          style={{ height: 40, borderRadius: 10, background: "#10B981", color: "white", fontSize: 14, fontWeight: 600, border: "none", cursor: (savingStyle || savingPersonality) ? "not-allowed" : "pointer", opacity: (savingStyle || savingPersonality) ? 0.7 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
        >
          {(savingStyle || savingPersonality) ? "Saving..." : personalitySaved ? "✓ Saved" : "Save Changes"}
        </button>
      </div>

      {/* ── RIGHT COLUMN ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10, overflowY: "auto", height: "100%" }}>

        {/* 4. AI Preview */}
        <div style={{ ...card, padding: "12px 16px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "#94A3B8" }}>4</span>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: 0 }}>AI Preview</h3>
            </div>
            <div style={{ display: "flex", gap: 4, background: "#F8FAFC", borderRadius: 8, padding: 3 }}>
              {(["email", "whatsapp", "sms"] as const).map(t => (
                <button key={t} onClick={() => setPreviewTab(t)} style={{ height: 26, padding: "0 10px", borderRadius: 6, border: "none", fontSize: 12, fontWeight: 600, cursor: "pointer", background: previewTab === t ? "white" : "transparent", color: previewTab === t ? "#10B981" : "#64748B", boxShadow: previewTab === t ? "0 1px 3px rgba(15,23,42,.08)" : "none" }}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <p style={{ fontSize: 12, color: "#64748B", margin: "0 0 8px" }}>See how Chipsen AI writes based on your settings.</p>
          <div style={{ background: "#F8FAFC", borderRadius: 8, padding: "14px 16px", fontSize: 13, color: "#334155", lineHeight: 1.8, whiteSpace: "pre-line", flex: 1, overflow: "auto" }}>
            {previewText[previewTab]}
          </div>
          <p style={{ fontSize: 11, color: "#94A3B8", margin: "10px 0 0", display: "flex", alignItems: "center", gap: 5 }}>
            <svg style={{ width: 12, height: 12, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
            Preview updates automatically when you change your settings.
          </p>
        </div>

        {/* 3. AI Personality */}
        <div style={{ ...card, padding: "20px 24px", flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#94A3B8" }}>3</span>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: 0 }}>AI Personality</h3>
          </div>
          <p style={{ fontSize: 12, color: "#64748B", margin: "0 0 10px" }}>Adjust how the AI communicates with your contacts.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 0, flex: 1, justifyContent: "space-evenly" }}>
            {PERSONALITY_SLIDERS.map(s => (
              <div key={s.key}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                  <span style={{ fontSize: 12, fontWeight: 500, color: "#0F172A" }}>{s.label}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 10, color: "#94A3B8", width: 72, flexShrink: 0 }}>{s.left}</span>
                  <div style={{ flex: 1, position: "relative" }}>
                    <input
                      type="range" min={0} max={100}
                      value={personality[s.key]}
                      onChange={e => setPersonality(p => ({ ...p, [s.key]: Number(e.target.value) }))}
                      style={{ width: "100%", accentColor: "#10B981", cursor: "pointer" }}
                    />
                  </div>
                  <span style={{ fontSize: 10, color: "#94A3B8", width: 72, flexShrink: 0, textAlign: "right" }}>{s.right}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

// ─── NotificationsTab ─────────────────────────────────────────────────────────
const PREF_CATEGORIES = [
  { key: "leadsClients",      label: "Leads & Clients",        icon: <svg style={{ width: 15, height: 15, color: "#64748B" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>, items: ["New lead added", "Lead assigned to you", "Lead status changed", "Offer received", "Lead note added"] },
  { key: "tasksReminders",    label: "Tasks & Reminders",      icon: <svg style={{ width: 15, height: 15, color: "#64748B" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>, items: ["Task due", "Task assigned to you", "Task completed", "Follow-up reminder"] },
  { key: "calendarViewings",  label: "Calendar & Viewings",    icon: <svg style={{ width: 15, height: 15, color: "#64748B" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0V11.25A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>, items: ["Viewing confirmed", "Viewing cancelled", "Appointment reminder (1h before)", "Viewing completed", "New appointment booked"] },
  { key: "properties",        label: "Properties",             icon: <svg style={{ width: 15, height: 15, color: "#64748B" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75" /></svg>, items: ["New property added", "Price changed", "Property match found"] },
  { key: "marketingCampaigns",label: "Marketing & Campaigns",  icon: <svg style={{ width: 15, height: 15, color: "#64748B" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 110-9h.75c.704 0 1.402-.03 2.09-.09m0 9.18c.253.962.584 1.892.985 2.783.247.55.06 1.21-.463 1.511l-.657.38c-.551.318-1.26.117-1.527-.461a20.845 20.845 0 01-1.44-4.282m3.102.069a18.03 18.03 0 01-.59-4.59c0-1.586.205-3.124.59-4.59m0 9.18a23.848 23.848 0 018.835 2.535M10.34 6.66a23.847 23.847 0 008.835-2.535m0 0A23.74 23.74 0 0018.795 3m.38 1.125a23.91 23.91 0 011.014 5.395m-1.014 8.855c-.118.38-.245.754-.38 1.125m.38-1.125a23.91 23.91 0 001.014-5.395m0-3.46c.495.413.811 1.035.811 1.73 0 .695-.316 1.317-.811 1.73m0-3.46a24.347 24.347 0 010 3.46" /></svg>, items: ["Campaign sent", "Campaign opened"] },
  { key: "systemUpdates",     label: "System & Updates",       icon: <svg style={{ width: 15, height: 15, color: "#64748B" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 010 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.02-.397-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.991a7.48 7.48 0 010-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.28z M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>, items: ["New feature available", "Maintenance alert", "Security alert"] },
] as const;

const PREVIEW_NOTIFICATIONS = [
  { type: "lead",        title: "New lead assigned",    body: "Pietheyn Hermans has been assigned to you.",              time: "2m ago",  color: "#10B981", bg: "#ECFDF5" },
  { type: "calendar",   title: "Viewing confirmed",     body: "Viewing for Noorseweg 21 on Jul 12 at 14:00.",            time: "15m ago", color: "#3B82F6", bg: "#EFF6FF" },
  { type: "task",       title: "Task reminder",         body: "Follow up with Linda Mijer is due today at 16:30.",       time: "1h ago",  color: "#F59E0B", bg: "#FFF7ED" },
  { type: "email",      title: "New email received",    body: "Emma de Vries sent you an email about Zandweg 8.",        time: "2h ago",  color: "#7C3AED", bg: "#F5F3FF" },
];

function NotificationsTab({ userId }: { userId: string | null }) {
  const [channels, setChannels] = useState({ inApp: true, email: true, whatsapp: false, browser: false });
  const [quietHours, setQuietHours] = useState({ enabled: true, from: "22:00", to: "07:00" });
  const [previewTab, setPreviewTab] = useState<"inapp" | "email" | "whatsapp">("inapp");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission>("default");
  const [prefs, setPrefs] = useState<Record<string, Record<string, boolean>>>(() =>
    Object.fromEntries(PREF_CATEGORIES.map(c => [c.key, Object.fromEntries(c.items.map((item, i) => [item, i < (c.items.length - 1)]))]))
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Load settings from Supabase on mount
  useEffect(() => {
    if (!userId) return;
    // Check current browser permission
    if ("Notification" in window) setBrowserPermission(Notification.permission);
    const supabase = createSupabaseBrowserClient();
    supabase.from("profiles").select("notification_settings").eq("id", userId).single().then(({ data }) => {
      if (!data?.notification_settings) return;
      const s = data.notification_settings;
      if (s.channels) setChannels(prev => ({ ...prev, ...s.channels }));
      if (s.quietHours) setQuietHours(prev => ({ ...prev, ...s.quietHours }));
      if (s.prefs) setPrefs(prev => ({ ...prev, ...s.prefs }));
    });
  }, [userId]);

  const card: React.CSSProperties = { background: "white", borderRadius: 12, border: "1px solid #E2E8F0", boxShadow: "0 1px 3px rgba(15,23,42,.06)" };
  const enabledCount = (key: string) => Object.values(prefs[key] ?? {}).filter(Boolean).length;

  async function handleChannelToggle(key: string) {
    // Requesting browser permission when that toggle is turned on
    if (key === "browser" && !channels.browser) {
      if ("Notification" in window) {
        const permission = await Notification.requestPermission();
        setBrowserPermission(permission);
        if (permission !== "granted") return; // Don't enable if denied
      }
    }
    setChannels(prev => ({ ...prev, [key]: !prev[key as keyof typeof prev] }));
  }

  async function save() {
    setSaving(true);
    if (userId) {
      const supabase = createSupabaseBrowserClient();
      await supabase.from("profiles").update({ notification_settings: { channels, quietHours, prefs } }).eq("id", userId);
    }
    setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 3000);
  }

  // Show a test browser notification
  function testBrowserNotification() {
    if (browserPermission === "granted") {
      new Notification("Chipsen — Test notification", {
        body: "Browser notifications are working correctly.",
        icon: "/favicon.png",
      });
    }
  }

  const CHANNEL_LIST = [
    { key: "inApp",    label: "In-app notifications",    desc: "Receive notifications inside Chipsen.",
      icon: <svg style={{ width: 17, height: 17, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" /></svg> },
    { key: "email",    label: "Email notifications",     desc: "Receive notifications via email.",
      icon: <svg style={{ width: 17, height: 17, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg> },
    { key: "whatsapp", label: "WhatsApp notifications",  desc: "Receive important updates on WhatsApp.",
      icon: <svg style={{ width: 17, height: 17, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" /></svg> },
    { key: "browser",  label: "Browser notifications",   desc: "Receive push notifications in your browser.",
      icon: <svg style={{ width: 17, height: 17, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 7.409A2.25 2.25 0 012.25 5.493V5.25" /></svg> },
  ] as const;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, height: "100%", overflow: "hidden" }}>
      {/* ── LEFT ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8, height: "100%", overflow: "hidden" }}>
        {/* 1. Channels */}
        <div style={{ ...card, padding: "20px 24px", flex: "0 0 auto" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 2 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#94A3B8" }}>1</span>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: 0 }}>Notification Channels</h3>
          </div>
          <p style={{ fontSize: 11, color: "#64748B", margin: "0 0 10px" }}>Choose where you want to receive notifications.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {CHANNEL_LIST.map(ch => (
              <div key={ch.key} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", background: "#F8FAFC", borderRadius: 10, border: "1px solid #F1F5F9" }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: "#ECFDF5", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{ch.icon}</div>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "#0F172A" }}>{ch.label}</p>
                  <p style={{ margin: 0, fontSize: 12, color: "#94A3B8" }}>{ch.desc}</p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {ch.key === "browser" && channels.browser && browserPermission === "granted" && (
                    <button onClick={testBrowserNotification} style={{ fontSize: 11, fontWeight: 600, color: "#10B981", background: "none", border: "1px solid #A7F3D0", borderRadius: 6, padding: "3px 8px", cursor: "pointer" }}>Test</button>
                  )}
                  {ch.key === "browser" && browserPermission === "denied" && (
                    <span style={{ fontSize: 11, color: "#EF4444" }}>Blocked by browser</span>
                  )}
                  <MiniToggle enabled={channels[ch.key]} onChange={() => handleChannelToggle(ch.key)} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Preferences */}
        <div style={{ ...card, padding: "20px 24px", flex: 1, display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 2 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#94A3B8" }}>2</span>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: 0 }}>Notification Preferences</h3>
            </div>
            <button onClick={() => setExpanded(null)} style={{ fontSize: 11, fontWeight: 600, color: "#10B981", background: "none", border: "none", cursor: "pointer" }}>Collapse all</button>
          </div>
          <p style={{ fontSize: 11, color: "#64748B", margin: "0 0 8px" }}>Choose what you want to be notified about.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 0, flex: 1, overflowY: "auto" }}>
            {PREF_CATEGORIES.map((cat, idx) => (
              <div key={cat.key} style={{ borderBottom: idx < PREF_CATEGORIES.length - 1 ? "1px solid #F1F5F9" : "none" }}>
                <button
                  onClick={() => setExpanded(expanded === cat.key ? null : cat.key)}
                  style={{ display: "flex", alignItems: "center", width: "100%", padding: "12px 0", border: "none", background: "transparent", cursor: "pointer", gap: 10 }}
                >
                  <span style={{ flexShrink: 0, display: "flex" }}>{cat.icon}</span>
                  <span style={{ fontSize: 14, fontWeight: 600, color: "#0F172A", flex: 1, textAlign: "left" }}>{cat.label}</span>
                  <span style={{ fontSize: 10, fontWeight: 600, background: "#ECFDF5", color: "#059669", padding: "2px 7px", borderRadius: 999 }}>{enabledCount(cat.key)} enabled</span>
                  <svg style={{ width: 14, height: 14, color: "#94A3B8", transform: expanded === cat.key ? "rotate(90deg)" : "none", transition: "transform 150ms" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
                </button>
                {expanded === cat.key && (
                  <div style={{ paddingBottom: 10, paddingLeft: 26 }}>
                    {cat.items.map(item => (
                      <div key={item} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "5px 0" }}>
                        <span style={{ fontSize: 12, color: "#475569" }}>{item}</span>
                        <MiniToggle enabled={prefs[cat.key]?.[item] ?? false} onChange={() => setPrefs(p => ({ ...p, [cat.key]: { ...p[cat.key], [item]: !p[cat.key]?.[item] } }))} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Save */}
        <button onClick={save} disabled={saving} style={{ height: 36, borderRadius: 10, background: "#10B981", color: "white", fontSize: 13, fontWeight: 600, border: "none", cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.7 : 1, flexShrink: 0 }}>
          {saving ? "Saving..." : saved ? "✓ Saved" : "Save Changes"}
        </button>
      </div>

      {/* ── RIGHT ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8, height: "100%", overflow: "hidden" }}>
        {/* 3. Preview */}
        <div style={{ ...card, padding: "20px 24px", flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 2 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#94A3B8" }}>3</span>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: 0 }}>Notification Preview</h3>
            </div>
            <div style={{ display: "flex", gap: 2, background: "#F8FAFC", borderRadius: 8, padding: 3 }}>
              {(["inapp", "email", "whatsapp"] as const).map(t => (
                <button key={t} onClick={() => setPreviewTab(t)} style={{ height: 24, padding: "0 10px", borderRadius: 6, border: "none", fontSize: 11, fontWeight: 600, cursor: "pointer", background: previewTab === t ? "white" : "transparent", color: previewTab === t ? "#10B981" : "#64748B", boxShadow: previewTab === t ? "0 1px 3px rgba(15,23,42,.08)" : "none" }}>
                  {t === "inapp" ? "In-app" : t === "email" ? "Email" : "WhatsApp"}
                </button>
              ))}
            </div>
          </div>
          <p style={{ fontSize: 11, color: "#64748B", margin: "0 0 8px" }}>This is how a notification will look.</p>

          {/* In-app preview */}
          {previewTab === "inapp" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
              {PREVIEW_NOTIFICATIONS.map((n, i) => (
                <div key={n.title} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "14px 0", borderBottom: i < PREVIEW_NOTIFICATIONS.length - 1 ? "1px solid #F1F5F9" : "none" }}>
                  <div style={{ width: 28, height: 28, borderRadius: 8, background: n.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    {n.type === "lead" ? <svg style={{ width: 14, height: 14, color: n.color }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>
                     : n.type === "calendar" ? <svg style={{ width: 14, height: 14, color: n.color }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0V11.25A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>
                     : n.type === "task" ? <svg style={{ width: 14, height: 14, color: n.color }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                     : <svg style={{ width: 14, height: 14, color: n.color }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg>}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "#0F172A" }}>{n.title}</p>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: "#64748B" }}>{n.body}</p>
                  </div>
                  <span style={{ fontSize: 11, color: "#94A3B8", whiteSpace: "nowrap", flexShrink: 0 }}>{n.time}</span>
                </div>
              ))}
            </div>
          )}

          {/* Email preview */}
          {previewTab === "email" && (
            <div style={{ background: "#F8FAFC", borderRadius: 10, border: "1px solid #E2E8F0", overflow: "hidden" }}>
              {/* Email header */}
              <div style={{ background: "white", borderBottom: "1px solid #E2E8F0", padding: "10px 14px" }}>
                <div style={{ display: "flex", gap: 6, marginBottom: 3 }}>
                  <span style={{ fontSize: 11, color: "#94A3B8", width: 40 }}>From</span>
                  <span style={{ fontSize: 11, color: "#475569" }}>Chipsen &lt;notifications@chipsen.nl&gt;</span>
                </div>
                <div style={{ display: "flex", gap: 6, marginBottom: 3 }}>
                  <span style={{ fontSize: 11, color: "#94A3B8", width: 40 }}>To</span>
                  <span style={{ fontSize: 11, color: "#475569" }}>piet@gmail.com</span>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <span style={{ fontSize: 11, color: "#94A3B8", width: 40 }}>Subject</span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: "#0F172A" }}>🔔 New lead assigned — Chipsen</span>
                </div>
              </div>
              {/* Email body */}
              <div style={{ padding: "12px 14px" }}>
                <p style={{ fontSize: 13, color: "#0F172A", margin: "0 0 10px", lineHeight: 1.6 }}>Hi Piet,</p>
                <p style={{ fontSize: 13, color: "#475569", margin: "0 0 10px", lineHeight: 1.6 }}>A new lead has been assigned to you:</p>
                <div style={{ background: "white", borderRadius: 8, border: "1px solid #E2E8F0", padding: "10px 12px", marginBottom: 10 }}>
                  <p style={{ margin: "0 0 4px", fontSize: 13, fontWeight: 700, color: "#0F172A" }}>Pietheyn Hermans</p>
                  <p style={{ margin: "0 0 2px", fontSize: 12, color: "#64748B" }}>📞 +31 6 12 34 56 78</p>
                  <p style={{ margin: 0, fontSize: 12, color: "#64748B" }}>📧 p.hermans@email.nl</p>
                </div>
                <button style={{ height: 32, padding: "0 16px", borderRadius: 8, background: "#10B981", color: "white", fontSize: 12, fontWeight: 600, border: "none", cursor: "pointer" }}>Open Lead →</button>
                <p style={{ fontSize: 11, color: "#94A3B8", margin: "10px 0 0" }}>You&apos;re receiving this because email notifications are enabled. <span style={{ textDecoration: "underline", cursor: "pointer" }}>Unsubscribe</span></p>
              </div>
            </div>
          )}

          {/* WhatsApp preview */}
          {previewTab === "whatsapp" && (
            <div style={{ background: "#ECE5DD", borderRadius: 10, padding: "14px", minHeight: 100 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "flex-end", marginBottom: 8 }}>
                <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#10B981", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <svg style={{ width: 14, height: 14, color: "white" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
                </div>
                <div style={{ background: "white", borderRadius: "12px 12px 12px 2px", padding: "8px 12px", maxWidth: "85%", boxShadow: "0 1px 2px rgba(0,0,0,.08)" }}>
                  <p style={{ margin: "0 0 2px", fontSize: 11, fontWeight: 700, color: "#10B981" }}>Chipsen</p>
                  <p style={{ margin: "0 0 4px", fontSize: 13, color: "#111827", lineHeight: 1.5 }}>🔔 <strong>Viewing confirmed!</strong></p>
                  <p style={{ margin: "0 0 4px", fontSize: 13, color: "#374151", lineHeight: 1.5 }}>Pietheyn Hermans confirmed the viewing at Noorseweg 21 on <strong>Jul 12 at 14:00</strong>.</p>
                  <p style={{ margin: 0, fontSize: 13, color: "#374151", lineHeight: 1.5 }}>Open Chipsen to see full details and prepare for the viewing.</p>
                  <p style={{ margin: "6px 0 0", fontSize: 10, color: "#94A3B8", textAlign: "right" }}>14:32 ✓✓</p>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <div style={{ background: "#DCF8C6", borderRadius: "12px 12px 2px 12px", padding: "8px 12px", maxWidth: "75%", boxShadow: "0 1px 2px rgba(0,0,0,.08)" }}>
                  <p style={{ margin: 0, fontSize: 13, color: "#111827" }}>Thanks, I&apos;ll be there! 👍</p>
                  <p style={{ margin: "4px 0 0", fontSize: 10, color: "#94A3B8", textAlign: "right" }}>14:33 ✓✓</p>
                </div>
              </div>
            </div>
          )}
          <p style={{ fontSize: 11, color: "#94A3B8", margin: "10px 0 0", display: "flex", alignItems: "center", gap: 5 }}>
            <svg style={{ width: 12, height: 12, color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
            Preview updates automatically when you change your settings.
          </p>
        </div>

        {/* 4. Quiet Hours */}
        <div style={{ ...card, padding: "20px 24px", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 2 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#94A3B8" }}>4</span>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: 0 }}>Quiet Hours</h3>
          </div>
          <p style={{ fontSize: 11, color: "#64748B", margin: "0 0 10px" }}>Choose when you don&apos;t want to receive notifications.</p>

          {/* Enable toggle */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", background: "#F8FAFC", borderRadius: 8, border: "1px solid #F1F5F9", marginBottom: 10 }}>
            <div style={{ width: 28, height: 28, borderRadius: 8, background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg style={{ width: 14, height: 14, color: "#3B82F6" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}><path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" /></svg>
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: "#0F172A" }}>Enable quiet hours</p>
              <p style={{ margin: 0, fontSize: 10, color: "#94A3B8" }}>Pause non-urgent notifications during selected hours.</p>
            </div>
            <MiniToggle enabled={quietHours.enabled} onChange={() => setQuietHours(p => ({ ...p, enabled: !p.enabled }))} />
          </div>

          {quietHours.enabled && (
            <>
              {/* From / To */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 8 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#64748B", display: "block", marginBottom: 6 }}>From</label>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, height: 40, padding: "0 12px", borderRadius: 10, border: "1px solid #E2E8F0", background: "white" }}>
                    <svg style={{ width: 14, height: 14, color: "#94A3B8" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <select value={quietHours.from} onChange={e => setQuietHours(p => ({ ...p, from: e.target.value }))} style={{ flex: 1, border: "none", outline: "none", fontSize: 13, color: "#0F172A", background: "transparent", cursor: "pointer" }}>
                      {Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, "0")}:00`).map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#64748B", display: "block", marginBottom: 6 }}>To</label>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, height: 40, padding: "0 12px", borderRadius: 10, border: "1px solid #E2E8F0", background: "white" }}>
                    <svg style={{ width: 14, height: 14, color: "#94A3B8" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <select value={quietHours.to} onChange={e => setQuietHours(p => ({ ...p, to: e.target.value }))} style={{ flex: 1, border: "none", outline: "none", fontSize: 13, color: "#0F172A", background: "transparent", cursor: "pointer" }}>
                      {Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, "0")}:00`).map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* Timezone */}
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#64748B", display: "block", marginBottom: 6 }}>Timezone</label>
                <div style={{ display: "flex", alignItems: "center", gap: 8, height: 40, padding: "0 12px", borderRadius: 10, border: "1px solid #E2E8F0", background: "white" }}>
                  <svg style={{ width: 14, height: 14, color: "#94A3B8" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253" /></svg>
                  <select defaultValue="amsterdam" style={{ flex: 1, border: "none", outline: "none", fontSize: 13, color: "#0F172A", background: "transparent", cursor: "pointer" }}>
                    <option value="amsterdam">(GMT+02:00) Amsterdam</option>
                    <option value="london">(GMT+01:00) London</option>
                    <option value="berlin">(GMT+02:00) Berlin</option>
                    <option value="paris">(GMT+02:00) Paris</option>
                    <option value="utc">(UTC+00:00) UTC</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {/* Info banner */}
          <div style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "10px 12px", background: "#EFF6FF", borderRadius: 9, border: "1px solid #BFDBFE" }}>
            <svg style={{ width: 14, height: 14, color: "#3B82F6", flexShrink: 0, marginTop: 1 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" /></svg>
            <p style={{ fontSize: 11, color: "#1D4ED8", margin: 0, lineHeight: 1.5 }}>Urgent notifications (task due, viewing today) will always be delivered.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── IntegrationsTab ──────────────────────────────────────────────────────────
// Official brand logos via Clearbit (free, no token required)
const SERVICE_ICONS: Record<string, { domain: string; bg: string }> = {
  "Google Calendar":   { domain: "google.com",      bg: "#EBF3FE" },
  "Google Contacts":   { domain: "google.com",      bg: "#E6F4EA" },
  "Gmail":             { domain: "gmail.com",       bg: "#FDECEA" },
  "WhatsApp Business": { domain: "whatsapp.com",    bg: "#E8FAF0" },
  "Zapier":            { domain: "zapier.com",      bg: "#FFF0EB" },
  "Outlook Calendar":  { domain: "microsoft.com",   bg: "#E5F2FC" },
  "Microsoft 365":     { domain: "microsoft.com",   bg: "#FDF0EB" },
  "Mailchimp":         { domain: "mailchimp.com",   bg: "#FFFDE7" },
  "Slack":             { domain: "slack.com",       bg: "#F4EAF5" },
  "Dropbox":           { domain: "dropbox.com",     bg: "#E5EEFF" },
  "OneDrive":          { domain: "microsoft.com",   bg: "#E5F2FC" },
  "HubSpot":           { domain: "hubspot.com",     bg: "#FFF1EE" },
  "Pipedrive":         { domain: "pipedrive.com",   bg: "#F1F2F2" },
  "Typeform":          { domain: "typeform.com",    bg: "#F1F1F1" },
  "Stripe":            { domain: "stripe.com",      bg: "#F0EFFF" },
  "Twilio":            { domain: "twilio.com",      bg: "#FEE9EC" },
  "Notion":            { domain: "notion.so",       bg: "#F1F1EF" },
};

const CONNECTED = [
  { name: "Google Calendar",   desc: "Sync appointments and viewings.",   detail: "piet@gmail.com"    },
  { name: "Google Contacts",   desc: "Sync and manage contacts.",         detail: "Last sync: 2h ago" },
  { name: "Gmail",             desc: "Send and receive emails.",          detail: "piet@gmail.com"    },
  { name: "WhatsApp Business", desc: "Send messages and notifications.", detail: "+31 6 12345678"    },
  { name: "Zapier",            desc: "Automate workflows and tasks.",     detail: "piet's Workspace"  },
];

const ALL_INTEGRATIONS = [
  { name: "Outlook Calendar",  desc: "Sync your Outlook calendar.",      cat: "Productivity"  },
  { name: "Microsoft 365",     desc: "Access your Microsoft 365 apps.",  cat: "Productivity"  },
  { name: "Mailchimp",         desc: "Sync contacts and campaigns.",      cat: "Marketing"     },
  { name: "Slack",             desc: "Get notifications in your Slack.",  cat: "Communication" },
  { name: "Dropbox",           desc: "Store and share documents.",        cat: "File Storage"  },
  { name: "OneDrive",          desc: "Store and share files securely.",   cat: "File Storage"  },
  { name: "HubSpot",           desc: "Sync contacts and deals.",          cat: "CRM"           },
  { name: "Pipedrive",         desc: "Sync your sales pipeline.",         cat: "CRM"           },
  { name: "Typeform",          desc: "Collect leads with forms.",         cat: "Marketing"     },
  { name: "Stripe",            desc: "Process payments securely.",        cat: "Payments"      },
  { name: "Twilio",            desc: "Send SMS and voice calls.",         cat: "Communication" },
  { name: "Notion",            desc: "Sync notes and documents.",         cat: "Productivity"  },
];

const CATEGORIES = ["All", "Communication", "Productivity", "CRM", "Marketing", "File Storage", "Automation", "Payments"];

const LOGODEV_TOKEN = process.env.NEXT_PUBLIC_LOGODEV_TOKEN;

function IntegrationIcon({ name, size = 40 }: { name: string; size?: number }) {
  const s = SERVICE_ICONS[name] ?? { domain: "example.com", bg: "#F1F5F9" };
  const imgSize = Math.round(size * 0.65);

  // Use logo.dev if token is set, otherwise fall back to Clearbit (free, no token)
  const src = LOGODEV_TOKEN
    ? `https://img.logo.dev/${s.domain}?token=${LOGODEV_TOKEN}&size=64&format=png`
    : `https://logo.clearbit.com/${s.domain}`;

  return (
    <div style={{ width: size, height: size, borderRadius: 10, background: s.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <img
        src={src}
        alt={name}
        width={imgSize}
        height={imgSize}
        style={{ objectFit: "contain", borderRadius: 6 }}
        onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
      />
    </div>
  );
}

function IntegrationsTab() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [showDisconnected, setShowDisconnected] = useState(false);

  const filtered = ALL_INTEGRATIONS.filter(i =>
    (category === "All" || i.cat === category) &&
    (!search || i.name.toLowerCase().includes(search.toLowerCase()))
  );

  const card: React.CSSProperties = { background: "white", borderRadius: 14, border: "1px solid #E2E8F0", boxShadow: "0 1px 3px rgba(15,23,42,.06)" };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 16, height: "100%", overflow: "hidden" }}>

      {/* ── LEFT: main content ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 14, overflowY: "auto", height: "100%" }}>

        {/* Connected integrations */}
        <div style={{ ...card, padding: "20px 24px" }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: "0 0 3px" }}>Connected integrations</h3>
              <p style={{ fontSize: 12, color: "#64748B", margin: 0 }}>Manage your active integrations and connections.</p>
            </div>
            <button style={{ display: "flex", alignItems: "center", gap: 6, height: 34, padding: "0 14px", borderRadius: 8, border: "1px solid #E2E8F0", background: "white", fontSize: 12, fontWeight: 600, color: "#475569", cursor: "pointer" }}>
              <svg style={{ width: 13, height: 13 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" /></svg>
              View webhooks
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {CONNECTED.map((item, i) => (
              <div key={item.name} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 0", borderBottom: i < CONNECTED.length - 1 ? "1px solid #F1F5F9" : "none" }}>
                <IntegrationIcon name={item.name} size={42} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "#0F172A" }}>{item.name}</p>
                  <p style={{ margin: "2px 0 0", fontSize: 12, color: "#94A3B8" }}>{item.desc}</p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, background: "#ECFDF5", color: "#059669", padding: "3px 10px", borderRadius: 999 }}>Connected</span>
                  <span style={{ fontSize: 12, color: "#64748B" }}>{item.detail}</span>
                  <button style={{ width: 28, height: 28, borderRadius: 7, border: "1px solid #E2E8F0", background: "white", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#64748B" }}>
                    <svg style={{ width: 14, height: 14 }} fill="currentColor" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={() => setShowDisconnected(v => !v)}
            style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 14, height: 34, padding: "0 14px", borderRadius: 8, border: "1px solid #E2E8F0", background: "white", fontSize: 12, fontWeight: 600, color: "#475569", cursor: "pointer" }}
          >
            {showDisconnected ? "Hide disconnected" : "Show disconnected (7)"}
            <svg style={{ width: 12, height: 12, transform: showDisconnected ? "rotate(180deg)" : "none" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
          </button>
        </div>

        {/* All integrations */}
        <div style={{ ...card, padding: "20px 24px", flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: "0 0 3px" }}>All integrations</h3>
              <p style={{ fontSize: 12, color: "#64748B", margin: 0 }}>Connect the tools you already use.</p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <div style={{ position: "relative" }}>
                <svg style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", width: 13, height: 13, color: "#94A3B8" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" /></svg>
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search integrations..." style={{ height: 34, paddingLeft: 32, paddingRight: 12, borderRadius: 8, border: "1px solid #E2E8F0", background: "white", fontSize: 12, color: "#0F172A", outline: "none", width: 200 }} />
              </div>
              <select value={category} onChange={e => setCategory(e.target.value)} style={{ height: 34, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E8F0", background: "white", fontSize: 12, color: "#475569", outline: "none", cursor: "pointer" }}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c === "All" ? "All categories" : c}</option>)}
              </select>
            </div>
          </div>

          {/* Category tabs */}
          <div style={{ display: "flex", gap: 0, borderBottom: "1px solid #E2E8F0", marginBottom: 16 }}>
            {CATEGORIES.map(c => (
              <button key={c} onClick={() => setCategory(c)} style={{ height: 36, padding: "0 12px", border: "none", background: "transparent", fontSize: 12, fontWeight: 600, cursor: "pointer", color: category === c ? "#10B981" : "#64748B", borderBottom: category === c ? "2px solid #10B981" : "2px solid transparent", marginBottom: -1 }}>
                {c}
              </button>
            ))}
          </div>

          {/* Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, overflowY: "auto", flex: 1 }}>
            {filtered.map(item => (
              <div key={item.name} style={{ border: "1px solid #E2E8F0", borderRadius: 12, padding: "16px", display: "flex", flexDirection: "column", gap: 10 }}>
                <IntegrationIcon name={item.name} size={38} />
                <div>
                  <p style={{ margin: "0 0 3px", fontSize: 13, fontWeight: 700, color: "#0F172A" }}>{item.name}</p>
                  <p style={{ margin: 0, fontSize: 11, color: "#94A3B8", lineHeight: 1.4 }}>{item.desc}</p>
                </div>
                <button style={{ height: 30, borderRadius: 7, border: "1px solid #E2E8F0", background: "white", fontSize: 12, fontWeight: 600, color: "#475569", cursor: "pointer", marginTop: "auto" }}>Connect</button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── RIGHT: sidebar ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 14, overflowY: "auto", height: "100%" }}>

        {/* Popular integrations */}
        <div style={{ ...card, padding: "20px 20px" }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 4 }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", margin: "0 0 2px" }}>Popular integrations</h3>
              <p style={{ fontSize: 12, color: "#64748B", margin: 0 }}>Discover and connect new tools.</p>
            </div>
            <button style={{ fontSize: 12, fontWeight: 600, color: "#10B981", background: "none", border: "none", cursor: "pointer" }}>Browse all</button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 0, marginTop: 12 }}>
            {ALL_INTEGRATIONS.slice(0, 5).map((item, i) => (
              <div key={item.name} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: i < 4 ? "1px solid #F1F5F9" : "none" }}>
                <IntegrationIcon name={item.name} size={34} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "#0F172A" }}>{item.name}</p>
                  <p style={{ margin: "1px 0 0", fontSize: 11, color: "#94A3B8", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.desc}</p>
                </div>
                <button style={{ height: 28, padding: "0 12px", borderRadius: 7, border: "1px solid #E2E8F0", background: "white", fontSize: 11, fontWeight: 600, color: "#475569", cursor: "pointer", flexShrink: 0 }}>Connect</button>
              </div>
            ))}
          </div>
        </div>

        {/* Integration help */}
        <div style={{ ...card, padding: "20px 20px", flex: 1, display: "flex", flexDirection: "column" }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", margin: "0 0 14px" }}>Integration help</h3>

          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {[
              { label: "How integrations work", desc: "Learn how to connect and manage tools.", icon: <svg style={{ width: 15, height: 15, color: "#64748B" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" /></svg> },
              { label: "API documentation",     desc: "Explore our API and webhooks.",         icon: <svg style={{ width: 15, height: 15, color: "#64748B" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" /></svg> },
              { label: "Need help?",            desc: "Visit our help center for guides.",      icon: <svg style={{ width: 15, height: 15, color: "#64748B" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" /></svg> },
            ].map((item, i) => (
              <button key={item.label} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", border: "none", background: "transparent", cursor: "pointer", textAlign: "left", borderBottom: i < 2 ? "1px solid #F1F5F9" : "none" }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = "0.7"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = "1"}
              >
                <div style={{ width: 32, height: 32, borderRadius: 8, background: "#F8FAFC", border: "1px solid #E2E8F0", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{item.icon}</div>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "#0F172A" }}>{item.label}</p>
                  <p style={{ margin: "1px 0 0", fontSize: 11, color: "#94A3B8" }}>{item.desc}</p>
                </div>
                <svg style={{ width: 14, height: 14, color: "#CBD5E1" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
              </button>
            ))}
          </div>

          {/* Build your own */}
          <div style={{ background: "linear-gradient(135deg,#F0FDF9,#ECFDF5)", borderRadius: 12, border: "1px solid #A7F3D0", padding: "16px", marginTop: 16 }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "#10B981", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <svg style={{ width: 16, height: 16, color: "white" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14.25 9.75L16.5 12l-2.25 2.25m-4.5 0L7.5 12l2.25-2.25M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z" /></svg>
              </div>
              <div>
                <p style={{ margin: "0 0 3px", fontSize: 13, fontWeight: 700, color: "#065F46" }}>Build your own integration</p>
                <p style={{ margin: "0 0 10px", fontSize: 11, color: "#059669", lineHeight: 1.5 }}>Use our API and webhooks to build custom integrations.</p>
                <button style={{ display: "flex", alignItems: "center", gap: 5, height: 30, padding: "0 12px", borderRadius: 7, border: "1px solid #A7F3D0", background: "white", fontSize: 12, fontWeight: 600, color: "#059669", cursor: "pointer" }}>
                  View developer docs
                  <svg style={{ width: 11, height: 11 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" /></svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniToggle({ enabled, onChange }: { enabled: boolean; onChange: () => void }) {
  return (
    <button type="button" onClick={onChange} style={{ position: "relative", width: 36, height: 20, borderRadius: 999, border: "none", background: enabled ? "#10B981" : "#E2E8F0", cursor: "pointer", transition: "background 200ms", flexShrink: 0 }}>
      <span style={{ position: "absolute", top: 2, left: enabled ? 18 : 2, width: 16, height: 16, borderRadius: "50%", background: "white", boxShadow: "0 1px 3px rgba(0,0,0,.15)", transition: "left 200ms" }} />
    </button>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
      <div style={{ marginTop: 1, flexShrink: 0 }}>{icon}</div>
      <div>
        <p style={{ fontSize: 11, fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.05em", margin: "0 0 2px" }}>{label}</p>
        <p style={{ fontSize: 13, fontWeight: 500, color: "#0F172A", margin: 0 }}>{value}</p>
      </div>
    </div>
  );
}

// ─── Smart Features ───────────────────────────────────────────────────────────
const SMART_FEATURES = [
  { key: "ai_summaries", label: "AI Summaries", description: "Automatically analyse every lead and keep the summary up to date as context changes." },
  { key: "auto_reminders", label: "Automatic Reminders", description: "Schedule follow-up reminders in the background — no manual setup needed." },
  { key: "ai_followup", label: "AI Follow-up Drafts", description: "Pre-write email and WhatsApp drafts after viewings, appointments, and status changes." },
  { key: "calendar_sync", label: "Calendar Sync", description: "Appointments are automatically added to your calendar with full lead context." },
  { key: "whatsapp_suggestions", label: "WhatsApp Suggestions", description: "Get a contextual message draft ready every time a lead interaction happens." },
];

function Toggle({ enabled, onChange }: { enabled: boolean; onChange: () => void }) {
  return (
    <button type="button" onClick={onChange} style={{ position: "relative", width: 44, height: 24, borderRadius: 999, border: "none", background: enabled ? "#10B981" : "#E2E8F0", cursor: "pointer", transition: "background 200ms", flexShrink: 0 }}>
      <span style={{ position: "absolute", top: 2, left: enabled ? 22 : 2, width: 20, height: 20, borderRadius: "50%", background: "white", boxShadow: "0 1px 3px rgba(0,0,0,.15)", transition: "left 200ms" }} />
    </button>
  );
}

function SmartFeatures() {
  const [features, setFeatures] = useState<Record<string, boolean>>(() => {
    try { const s = localStorage.getItem("chipsen_smart_features"); if (s) return JSON.parse(s); } catch {}
    return { ai_summaries: true, auto_reminders: true, ai_followup: true, calendar_sync: true, whatsapp_suggestions: true };
  });
  function toggle(key: string) {
    setFeatures(prev => {
      const next = { ...prev, [key]: !prev[key] };
      try { localStorage.setItem("chipsen_smart_features", JSON.stringify(next)); } catch {}
      return next;
    });
  }
  return (
    <div style={{ background: "white", borderRadius: 16, border: "1px solid #E2E8F0", padding: "18px 24px", boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}>
      <h2 style={{ fontSize: 18, fontWeight: 700, color: "#0F172A", margin: "0 0 4px" }}>Smart Features</h2>
      <p style={{ fontSize: 14, color: "#64748B", margin: "0 0 24px" }}>The CRM works quietly in the background. Turn off anything you don&apos;t need.</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {SMART_FEATURES.map(f => (
          <div key={f.key} style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 24 }}>
            <div>
              <p style={{ fontSize: 14, fontWeight: 600, color: "#0F172A", margin: "0 0 3px" }}>{f.label}</p>
              <p style={{ fontSize: 13, color: "#94A3B8", margin: 0, lineHeight: 1.5 }}>{f.description}</p>
            </div>
            <Toggle enabled={features[f.key] ?? true} onChange={() => toggle(f.key)} />
          </div>
        ))}
      </div>
    </div>
  );
}
