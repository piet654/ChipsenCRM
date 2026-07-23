"use client";

import { useState } from "react";

const TYPE_GRADIENTS: Record<string, string> = {
  House: "from-teal-500 to-teal-600",
  Apartment: "from-violet-500 to-purple-600",
  Condo: "from-cyan-500 to-teal-600",
  Townhouse: "from-amber-500 to-orange-600",
  Land: "from-emerald-500 to-teal-600",
  Commercial: "from-slate-600 to-slate-800",
};

const ENERGY_COLORS: Record<string, string> = {
  "A+++": "#16A34A", "A++": "#16A34A", "A+": "#22C55E", A: "#22C55E",
  B: "#84CC16", C: "#EAB308", D: "#F59E0B", E: "#F97316", F: "#EF4444", G: "#DC2626",
};

function StatusBadge({ status }: { status: string }) {
  if (status === "sold")
    return <span style={{ background: "rgba(239,68,68,0.88)", color: "white", fontSize: "11px", fontWeight: 600, padding: "4px 10px", borderRadius: "999px", backdropFilter: "blur(4px)" }}>Sold</span>;
  if (status === "under offer")
    return <span style={{ background: "rgba(245,158,11,0.88)", color: "white", fontSize: "11px", fontWeight: 600, padding: "4px 10px", borderRadius: "999px", backdropFilter: "blur(4px)" }}>Under Offer</span>;
  return <span style={{ background: "rgba(16,185,129,0.88)", color: "white", fontSize: "11px", fontWeight: 600, padding: "4px 10px", borderRadius: "999px", backdropFilter: "blur(4px)" }}>Available</span>;
}

export default function PropertyCard({
  property,
  onEdit,
  onDelete,
  onMatch,
}: {
  property: any;
  onEdit: () => void;
  onDelete: () => void;
  onMatch: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [hearted, setHearted] = useState(false);
  const gradient = TYPE_GRADIENTS[property.property_type] ?? TYPE_GRADIENTS.House;
  const coverImage = property.image_urls?.[0];
  const photoCount = property.image_urls?.length ?? 0;
  const energyColor = ENERGY_COLORS[property.energy_label] ?? "#94A3B8";

  return (
    <div
      className="group"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: "white",
        borderRadius: "20px",
        border: "1px solid #E2E8F0",
        overflow: "hidden",
        transform: hovered ? "translateY(-2px)" : "translateY(0)",
        boxShadow: hovered ? "0 12px 32px rgba(15,23,42,.10)" : "0 1px 3px rgba(15,23,42,.06)",
        transition: "transform 200ms ease, box-shadow 200ms ease",
        cursor: "pointer",
      }}
      onClick={onEdit}
    >
      {/* Image area */}
      <div
        className={`relative overflow-hidden ${!coverImage ? `bg-gradient-to-br ${gradient}` : ""}`}
        style={{ height: "220px" }}
      >
        {coverImage ? (
          <img src={coverImage} alt={property.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg style={{ width: "48px", height: "48px", color: "rgba(255,255,255,0.4)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75" />
            </svg>
          </div>
        )}

        {/* Dark gradient overlay */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.45) 0%, transparent 55%)" }} />

        {/* Type badge — top left */}
        <div style={{ position: "absolute", top: "12px", left: "12px" }}>
          <span style={{ background: "rgba(0,0,0,0.52)", backdropFilter: "blur(6px)", color: "white", fontSize: "10px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", padding: "4px 10px", borderRadius: "8px" }}>
            {property.property_type ?? "Property"}
          </span>
        </div>

        {/* Status badge — top right */}
        <div style={{ position: "absolute", top: "12px", right: "12px" }}>
          <StatusBadge status={property.status} />
        </div>

        {/* Photo count — bottom left */}
        {photoCount > 0 && (
          <div style={{ position: "absolute", bottom: "12px", left: "12px", background: "rgba(0,0,0,0.55)", color: "white", fontSize: "12px", fontWeight: 500, padding: "4px 10px", borderRadius: "999px", display: "flex", alignItems: "center", gap: "5px" }}>
            <svg style={{ width: "13px", height: "13px" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
            </svg>
            {photoCount} photo{photoCount !== 1 ? "s" : ""}
          </div>
        )}

        {/* Heart button — bottom right */}
        <button
          onClick={(e) => { e.stopPropagation(); setHearted(h => !h); }}
          style={{
            position: "absolute", bottom: "12px", right: "12px",
            width: "32px", height: "32px", borderRadius: "50%",
            background: "rgba(255,255,255,0.2)", backdropFilter: "blur(6px)",
            border: "1px solid rgba(255,255,255,0.3)",
            display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
          }}
        >
          <svg style={{ width: "15px", height: "15px", color: hearted ? "#F43F5E" : "white" }} fill={hearted ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
          </svg>
        </button>

        {/* Hover actions — overlay bottom */}
        <div
          style={{
            position: "absolute", bottom: 0, left: 0, right: 0,
            padding: "12px 14px",
            display: "flex", gap: "8px",
            opacity: hovered ? 1 : 0,
            transition: "opacity 180ms ease",
          }}
        >
          <button
            onClick={(e) => { e.stopPropagation(); onMatch(); }}
            style={{ width: "32px", height: "32px", borderRadius: "8px", background: "rgba(255,255,255,0.92)", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
            title="Find matching leads"
          >
            <svg style={{ width: "14px", height: "14px", color: "#7C3AED" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
            </svg>
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(); }}
            style={{ width: "32px", height: "32px", borderRadius: "8px", background: "rgba(255,255,255,0.92)", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
            title="Edit"
          >
            <svg style={{ width: "14px", height: "14px", color: "#475569" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487z" />
            </svg>
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            style={{ width: "32px", height: "32px", borderRadius: "8px", background: "rgba(255,255,255,0.92)", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
            title="Delete"
          >
            <svg style={{ width: "14px", height: "14px", color: "#EF4444" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916" />
            </svg>
          </button>
        </div>
      </div>

      {/* Card body */}
      <div style={{ padding: "20px" }}>
        <h3 style={{ fontSize: "18px", fontWeight: 700, color: "#0F172A", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {property.name}
        </h3>

        {property.location && (
          <p style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "13px", color: "#94A3B8", marginTop: "6px", marginBottom: 0 }}>
            <svg style={{ width: "13px", height: "13px", flexShrink: 0 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
            </svg>
            {property.location}
          </p>
        )}

        <p style={{ fontSize: "22px", fontWeight: 700, color: "#10B981", marginTop: "10px", marginBottom: 0 }}>
          {property.price ? `€${Number(property.price).toLocaleString("en-IE")}` : "Price on request"}
        </p>

        {/* Details row */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px", marginTop: "12px", flexWrap: "wrap" }}>
          {property.square_meters != null && (
            <span style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "13px", color: "#64748B" }}>
              <svg style={{ width: "14px", height: "14px" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
              </svg>
              {property.square_meters} m²
            </span>
          )}
          {property.bedrooms != null && (
            <span style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "13px", color: "#64748B" }}>
              <svg style={{ width: "14px", height: "14px" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5V18M3 9.75h18M3 9.75v8.25M21 7.5V18M3 18h18M5.25 9.75v-2.25a1.5 1.5 0 011.5-1.5h10.5a1.5 1.5 0 011.5 1.5v2.25" />
              </svg>
              {property.bedrooms} bd
            </span>
          )}
          {property.bathrooms != null && (
            <span style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "13px", color: "#64748B" }}>
              <svg style={{ width: "14px", height: "14px" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L9 8.25M16.5 21L15 8.25M3.75 12h16.5M5.5 8.25l1.262-3.155A2.25 2.25 0 018.857 3.75h6.286a2.25 2.25 0 012.095 1.345L18.5 8.25" />
              </svg>
              {property.bathrooms} ba
            </span>
          )}
          {property.garden_size != null && (
            <span style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "13px", color: "#64748B" }}>
              <svg style={{ width: "14px", height: "14px" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v18m0-18c-2.5 2-4 4.5-4 7s1.5 5 4 7m0-14c2.5 2 4 4.5 4 7s-1.5 5-4 7M5 12h14" />
              </svg>
              {property.garden_size} m² garden
            </span>
          )}
          {property.energy_label && (
            <span style={{ width: "22px", height: "20px", borderRadius: "5px", background: energyColor, color: "white", fontSize: "10px", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {property.energy_label}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
