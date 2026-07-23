"use client";

import { useState } from "react";
import InboxClient from "./InboxClient";
import ComposeModal from "./ComposeModal";

export default function InboxWrapper() {
  const [showCompose, setShowCompose] = useState(false);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      {/* Top bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 28px", height: "60px", borderBottom: "1px solid #E2E8F0", background: "white", flexShrink: 0 }}>
        <h1 style={{ fontSize: "20px", fontWeight: 700, color: "#0F172A", margin: 0 }}>Conversations</h1>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            onClick={() => setShowCompose(true)}
            style={{ display: "flex", alignItems: "center", gap: "6px", height: "38px", padding: "0 14px", borderRadius: "10px", border: "none", background: "#10B981", color: "white", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}
          >
            <svg style={{ width: 14, height: 14 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
            Compose
            <svg style={{ width: 12, height: 12, marginLeft: 2 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
          </button>
        </div>
      </div>

      {/* 3-column inbox */}
      <div style={{ flex: 1, overflow: "hidden", display: "flex" }}>
        <InboxClient />
      </div>

      {/* Compose modal */}
      {showCompose && (
        <ComposeModal onClose={() => setShowCompose(false)} />
      )}
    </div>
  );
}
