"use client";

const TYPE_OPTIONS = ["House", "Apartment", "Condo", "Townhouse", "Land", "Commercial"];
const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "available", label: "Available" },
  { value: "under offer", label: "Under Offer" },
  { value: "sold", label: "Sold" },
];
const BED_BATH_OPTIONS = ["0", "1", "2", "3", "4", "5"];
const ENERGY_LABEL_OPTIONS = ["A+++", "A++", "A+", "A", "B", "C", "D", "E", "F", "G"];

export type PropertyFiltersState = {
  search: string;
  location: string;
  propertyType: string;
  status: string;
  minPrice: string;
  maxPrice: string;
  minSqm: string;
  maxSqm: string;
  minBeds: string;
  minBaths: string;
  minGarden: string;
  maxGarden: string;
  energyLabel: string;
};

export const DEFAULT_FILTERS: PropertyFiltersState = {
  search: "",
  location: "all",
  propertyType: "all",
  status: "all",
  minPrice: "",
  maxPrice: "",
  minSqm: "",
  maxSqm: "",
  minBeds: "0",
  minBaths: "0",
  minGarden: "",
  maxGarden: "",
  energyLabel: "all",
};

function digitsOnly(e: React.KeyboardEvent<HTMLInputElement>) {
  if (
    ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Enter", "Escape", "Home", "End"].includes(e.key) ||
    e.ctrlKey || e.metaKey
  ) return;
  if (!/^[0-9]$/.test(e.key)) e.preventDefault();
}

const selectStyle: React.CSSProperties = {
  height: "40px", padding: "0 12px", borderRadius: "10px",
  border: "1px solid #E2E8F0", background: "white",
  fontSize: "13px", color: "#475569", outline: "none", cursor: "pointer",
  appearance: "auto",
};

const rangeInputContainerStyle: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: "6px",
  height: "40px", padding: "0 12px", borderRadius: "10px",
  border: "1px solid #E2E8F0", background: "white",
};

export default function PropertyFilters({
  filters,
  onChange,
  locations,
  sort,
  onSortChange,
  viewMode,
  onViewModeChange,
}: {
  filters: PropertyFiltersState;
  onChange: (filters: PropertyFiltersState) => void;
  locations: string[];
  sort: string;
  onSortChange: (sort: string) => void;
  viewMode: "grid" | "list";
  onViewModeChange: (mode: "grid" | "list") => void;
}) {
  function set<K extends keyof PropertyFiltersState>(key: K, value: PropertyFiltersState[K]) {
    onChange({ ...filters, [key]: value });
  }

  const isFiltered = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);

  return (
    <div style={{
      background: "white", borderRadius: "16px", border: "1px solid #E2E8F0",
      padding: "20px", marginBottom: "20px",
      boxShadow: "0 1px 3px rgba(15,23,42,.06)",
    }}>
      {/* Row 1: Search + Clear */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "14px" }}>
        <div style={{ flex: 1, position: "relative" }}>
          <svg style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", width: "16px", height: "16px", color: "#94A3B8", pointerEvents: "none" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
          </svg>
          <input
            type="text"
            value={filters.search}
            onChange={(e) => set("search", e.target.value)}
            placeholder="Search by name, location, or description..."
            style={{ width: "100%", height: "40px", paddingLeft: "38px", paddingRight: "12px", borderRadius: "10px", border: "1px solid #E2E8F0", background: "white", fontSize: "13px", color: "#0F172A", outline: "none", boxSizing: "border-box" }}
          />
        </div>
        {isFiltered && (
          <button
            onClick={() => onChange(DEFAULT_FILTERS)}
            style={{ display: "flex", alignItems: "center", gap: "6px", height: "40px", padding: "0 14px", borderRadius: "10px", border: "1px solid #E2E8F0", background: "white", fontSize: "13px", color: "#64748B", cursor: "pointer", whiteSpace: "nowrap" }}
          >
            Clear filters
            <svg style={{ width: "14px", height: "14px" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
          </button>
        )}
      </div>

      {/* Row 2: Dropdowns */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "10px", marginBottom: "10px" }}>
        <select value={filters.location} onChange={(e) => set("location", e.target.value)} style={selectStyle}>
          <option value="all">All Locations</option>
          {locations.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
        </select>

        <select value={filters.propertyType} onChange={(e) => set("propertyType", e.target.value)} style={selectStyle}>
          <option value="all">All Types</option>
          {TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>

        <select value={filters.minBeds} onChange={(e) => set("minBeds", e.target.value)} style={selectStyle}>
          {BED_BATH_OPTIONS.map((n) => <option key={n} value={n}>{n === "0" ? "Any Bedrooms" : `${n}+ Bedrooms`}</option>)}
        </select>

        <select value={filters.minBaths} onChange={(e) => set("minBaths", e.target.value)} style={selectStyle}>
          {BED_BATH_OPTIONS.map((n) => <option key={n} value={n}>{n === "0" ? "Any Bathrooms" : `${n}+ Bathrooms`}</option>)}
        </select>

        <select value={filters.energyLabel} onChange={(e) => set("energyLabel", e.target.value)} style={selectStyle}>
          <option value="all">All Energy Labels</option>
          {ENERGY_LABEL_OPTIONS.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
      </div>

      {/* Row 3: Ranges */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px", marginBottom: "14px" }}>
        <div style={rangeInputContainerStyle}>
          <span style={{ fontSize: "13px", color: "#94A3B8" }}>€</span>
          <input value={filters.minPrice} onChange={(e) => set("minPrice", e.target.value.replace(/\D/g, ""))} onKeyDown={digitsOnly} inputMode="numeric" placeholder="Min price" style={{ flex: 1, border: "none", outline: "none", fontSize: "13px", background: "transparent" }} />
        </div>
        <div style={rangeInputContainerStyle}>
          <span style={{ fontSize: "13px", color: "#94A3B8" }}>€</span>
          <input value={filters.maxPrice} onChange={(e) => set("maxPrice", e.target.value.replace(/\D/g, ""))} onKeyDown={digitsOnly} inputMode="numeric" placeholder="Max price" style={{ flex: 1, border: "none", outline: "none", fontSize: "13px", background: "transparent" }} />
        </div>
        <div style={rangeInputContainerStyle}>
          <input value={filters.minSqm} onChange={(e) => set("minSqm", e.target.value.replace(/\D/g, ""))} onKeyDown={digitsOnly} inputMode="numeric" placeholder="Min m²" style={{ flex: 1, border: "none", outline: "none", fontSize: "13px", background: "transparent" }} />
          <span style={{ fontSize: "13px", color: "#94A3B8" }}>m²</span>
        </div>
        <div style={rangeInputContainerStyle}>
          <input value={filters.maxSqm} onChange={(e) => set("maxSqm", e.target.value.replace(/\D/g, ""))} onKeyDown={digitsOnly} inputMode="numeric" placeholder="Max m²" style={{ flex: 1, border: "none", outline: "none", fontSize: "13px", background: "transparent" }} />
          <span style={{ fontSize: "13px", color: "#94A3B8" }}>m²</span>
        </div>
        <div style={rangeInputContainerStyle}>
          <input value={filters.minGarden} onChange={(e) => set("minGarden", e.target.value.replace(/\D/g, ""))} onKeyDown={digitsOnly} inputMode="numeric" placeholder="Min garden" style={{ flex: 1, border: "none", outline: "none", fontSize: "13px", background: "transparent" }} />
          <span style={{ fontSize: "13px", color: "#94A3B8" }}>m²</span>
        </div>
        <div style={rangeInputContainerStyle}>
          <input value={filters.maxGarden} onChange={(e) => set("maxGarden", e.target.value.replace(/\D/g, ""))} onKeyDown={digitsOnly} inputMode="numeric" placeholder="Max garden" style={{ flex: 1, border: "none", outline: "none", fontSize: "13px", background: "transparent" }} />
          <span style={{ fontSize: "13px", color: "#94A3B8" }}>m²</span>
        </div>
      </div>

      {/* Row 4: Status pills + Sort + View toggle */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          {STATUS_OPTIONS.map((s) => {
            const isActive = filters.status === s.value;
            return (
              <button
                key={s.value}
                onClick={() => set("status", s.value)}
                style={{
                  height: "34px", padding: "0 14px", borderRadius: "8px", fontSize: "13px", fontWeight: 600,
                  border: isActive ? "none" : "1px solid #E2E8F0",
                  background: isActive ? "#10B981" : "white",
                  color: isActive ? "white" : "#475569",
                  cursor: "pointer", transition: "all 150ms ease",
                }}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "13px", color: "#64748B" }}>
            <span style={{ fontWeight: 600 }}>Sort by</span>
          </div>
          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            style={{ ...selectStyle, height: "34px", fontSize: "13px" }}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          {/* Grid / List toggle */}
          <div style={{ display: "flex", border: "1px solid #E2E8F0", borderRadius: "8px", overflow: "hidden" }}>
            <button
              onClick={() => onViewModeChange("grid")}
              style={{ width: "34px", height: "34px", display: "flex", alignItems: "center", justifyContent: "center", background: viewMode === "grid" ? "#0F172A" : "white", border: "none", cursor: "pointer", color: viewMode === "grid" ? "white" : "#64748B" }}
            >
              <svg style={{ width: "15px", height: "15px" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
              </svg>
            </button>
            <button
              onClick={() => onViewModeChange("list")}
              style={{ width: "34px", height: "34px", display: "flex", alignItems: "center", justifyContent: "center", background: viewMode === "list" ? "#0F172A" : "white", border: "none", cursor: "pointer", color: viewMode === "list" ? "white" : "#64748B", borderLeft: "1px solid #E2E8F0" }}
            >
              <svg style={{ width: "15px", height: "15px" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
