"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import UserMenu from "./auth/UserMenu";
import { LogoSidebar, LogoDark } from "./Logo";
import { usePermissions } from "@/lib/usePermissions";

type NavItem = {
  href: string;
  label: string;
  icon: string;
  exact?: boolean;
  disabled?: boolean;
};

type NavSection = {
  label: string;
  items: NavItem[];
};

const NAV_SECTIONS: NavSection[] = [
  {
    label: "Overview",
    items: [
      { href: "/", label: "Dashboard", exact: true, icon: "M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" },
      { href: "/analytics", label: "Analytics", icon: "M3 13.125c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" },
    ],
  },
  {
    label: "Sales",
    items: [
      { href: "/leads", label: "Leads", icon: "M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" },
      { href: "/pipeline", label: "Pipeline", icon: "M3.75 4.5h16.5v2.379a1.5 1.5 0 01-.44 1.06l-5.37 5.37a1.5 1.5 0 00-.44 1.061v4.245a1.5 1.5 0 01-.659 1.242l-2.25 1.53a1.5 1.5 0 01-2.341-1.242v-5.775a1.5 1.5 0 00-.44-1.06l-5.37-5.37a1.5 1.5 0 01-.44-1.061V4.5z" },
      { href: "/calendar", label: "Calendar", icon: "M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0V11.25A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" },
      { href: "/properties", label: "Properties", icon: "M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21" },
    ],
  },
  {
    label: "Communications",
    items: [
      { href: "/conversations", label: "Conversations", icon: "M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" },
      { href: "/tasks", label: "Tasks", icon: "M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/settings", label: "Settings", icon: "M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 010 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.02-.397-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.991a7.48 7.48 0 010-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.28z M15 12a3 3 0 11-6 0 3 3 0 016 0z" },
      { href: "/team", label: "Team", icon: "M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" },
    ],
  },
];

function ThemeSegmentedControl() {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
    setMounted(true);
  }, []);

  function toggle() {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  }

  if (!mounted) return <div style={{ height: 36 }} />;

  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      background: "rgba(255,255,255,.04)",
      borderRadius: 999,
      padding: "3px 4px",
      gap: 2,
    }}>
      {/* Sun */}
      <button
        type="button"
        onClick={() => isDark && toggle()}
        aria-label="Light mode"
        style={{
          display: "flex", alignItems: "center", justifyContent: "center",
          width: 32, height: 30, borderRadius: 999, border: "none", cursor: "pointer",
          background: !isDark ? "rgba(255,255,255,.10)" : "transparent",
          color: !isDark ? "#F8FAFC" : "rgba(255,255,255,.40)",
          transition: "all 200ms ease",
        }}
      >
        <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
        </svg>
      </button>
      {/* Moon */}
      <button
        type="button"
        onClick={() => !isDark && toggle()}
        aria-label="Dark mode"
        style={{
          display: "flex", alignItems: "center", justifyContent: "center",
          width: 32, height: 30, borderRadius: 999, border: "none", cursor: "pointer",
          background: isDark ? "rgba(255,255,255,.10)" : "transparent",
          color: isDark ? "#F8FAFC" : "rgba(255,255,255,.40)",
          transition: "all 200ms ease",
        }}
      >
        <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
        </svg>
      </button>
    </div>
  );
}

export default function Sidebar({
  userName,
  userAvatar,
  teamName,
}: {
  userName: string;
  userAvatar: string | null;
  teamName?: string | null;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { permissions } = usePermissions();

  // Map nav href to permission key
  const PERMISSION_MAP: Record<string, keyof typeof permissions> = {
    "/":           "dashboard",
    "/analytics":  "analytics",
    "/leads":      "leads",
    "/pipeline":   "pipeline",
    "/calendar":   "calendar",
    "/properties": "properties",
    "/conversations": "inbox",
    "/tasks":      "tasks",
    "/settings":   "settings",
    "/team":       "team",
  };

  function hasPermission(href: string): boolean {
    const key = PERMISSION_MAP[href];
    if (!key) return true; // unknown routes are allowed
    return permissions[key] !== false;
  }

  const sidebarContent = (
    <div style={{
      width: 260,
      background: "#0F172A",
      borderRight: "1px solid rgba(255,255,255,.05)",
      height: "100vh",
      display: "flex",
      flexDirection: "column",
      fontFamily: "Inter, system-ui, sans-serif",
      overflowY: "auto",
      overflowX: "hidden",
    }}>
      {/* Logo */}
      <div style={{ padding: "24px 20px 8px" }}>
        <LogoSidebar teamName={teamName} />
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: "0 12px" }}>
        {NAV_SECTIONS.map((section, si) => {
          // Check if any items in this section are visible
          const hasVisibleItems = section.items.some(item =>
            !item.disabled && hasPermission(item.href)
          );
          // Hide entire section if nothing is visible
          if (!hasVisibleItems) return null;

          return (
          <div key={section.label} style={{ marginTop: si === 0 ? 16 : 40 }}>
            {/* Section label */}
            <p style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: ".15em",
              textTransform: "uppercase",
              color: "rgba(255,255,255,.45)",
              padding: "0 12px",
              marginBottom: 4,
            }}>
              {section.label}
            </p>

            {section.items.map((item) => {
              const isDisabled = item.disabled === true;
              const isExact = item.exact === true;
              const isActive = !isDisabled && (isExact ? pathname === item.href : pathname.startsWith(item.href) && item.href !== "#");
              const isLocked = !isDisabled && !hasPermission(item.href);

              // Hide items the user has no permission to see
              if (isLocked) return null;

              if (isDisabled) {
                return (
                  <div key={item.label} style={{
                    display: "flex", alignItems: "center", gap: 12,
                    height: 44, padding: "0 12px", borderRadius: 12,
                    opacity: 0.4, cursor: "not-allowed", userSelect: "none",
                  }}>
                    <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="rgba(255,255,255,.80)" strokeWidth={1.8}>
                      <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                    </svg>
                    <span style={{ fontSize: 15, fontWeight: 500, color: "rgba(255,255,255,.80)", flex: 1 }}>{item.label}</span>
                    <span style={{ fontSize: 9, fontWeight: 600, letterSpacing: ".1em", color: "rgba(255,255,255,.40)", background: "rgba(255,255,255,.06)", padding: "2px 6px", borderRadius: 4, textTransform: "uppercase" }}>Soon</span>
                  </div>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  style={{
                    display: "flex", alignItems: "center", gap: 12,
                    height: 44, padding: "0 12px",
                    borderRadius: 12,
                    textDecoration: "none",
                    position: "relative",
                    transition: "all 200ms ease",
                    background: isActive ? "rgba(16,185,129,.15)" : "transparent",
                    boxShadow: isActive ? "0 0 0 1px rgba(16,185,129,.15)" : "none",
                    borderLeft: isActive ? "3px solid #10B981" : "3px solid transparent",
                    marginBottom: 1,
                  }}
                  className="sidebar-nav-item"
                >
                  <svg
                    width="20" height="20" fill="none" viewBox="0 0 24 24"
                    stroke={isActive ? "#10B981" : "rgba(255,255,255,.65)"}
                    strokeWidth={1.8}
                    style={{ flexShrink: 0, transition: "stroke 200ms ease" }}
                  >
                    {item.icon.split(" M").map((d, i) => (
                      <path key={i} strokeLinecap="round" strokeLinejoin="round" d={i === 0 ? d : `M${d}`} />
                    ))}
                  </svg>
                  <span style={{
                    fontSize: 15, fontWeight: 500,
                    color: isActive ? "#F8FAFC" : "rgba(255,255,255,.80)",
                    transition: "color 200ms ease",
                  }}>
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div style={{ padding: "12px 12px 20px" }}>
        {/* User card */}
        <div style={{
          background: "rgba(255,255,255,.04)",
          borderRadius: 12,
          padding: "10px 12px",
          marginBottom: 10,
        }}>
          <UserMenu initialName={userName} initialAvatar={userAvatar} />
        </div>

        {/* Theme segmented control */}
        <div style={{ display: "flex", justifyContent: "center" }}>
          <ThemeSegmentedControl />
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="md:hidden flex items-center justify-between" style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 30,
        background: "#0F172A", padding: "12px 16px",
        borderBottom: "1px solid rgba(255,255,255,.05)",
      }}>
        <LogoDark height={26} />
        <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open menu"
          style={{ padding: 8, borderRadius: 8, background: "transparent", border: "none", cursor: "pointer", color: "rgba(255,255,255,.80)" }}>
          <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
        </button>
      </div>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 40 }}
          className="md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile drawer */}
      <div className="md:hidden" style={{
        position: "fixed", inset: "0 auto 0 0", zIndex: 50,
        transform: mobileOpen ? "translateX(0)" : "translateX(-100%)",
        transition: "transform 200ms ease",
      }}>
        {sidebarContent}
      </div>

      {/* Desktop sidebar */}
      <div className="hidden md:block flex-shrink-0">
        {sidebarContent}
      </div>

      <style>{`
        .sidebar-nav-item:hover {
          background: rgba(255,255,255,.06) !important;
        }
        .sidebar-nav-item:hover span {
          color: #F8FAFC !important;
        }
        .sidebar-nav-item:hover svg {
          stroke: rgba(255,255,255,.90) !important;
        }
      `}</style>
    </>
  );
}
