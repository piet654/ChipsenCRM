"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import PropertyCard from "./PropertyCard";
import PropertyModal from "./PropertyModal";
import ConfirmModal from "./ConfirmModal";
import LeadMatchesModal from "./LeadMatchesModal";
import PropertyFilters, { DEFAULT_FILTERS, type PropertyFiltersState } from "./PropertyFilters";
import { useToast } from "./ui/Toast";

const ITEMS_PER_PAGE = 12;

function StatCard({ value, label, sub, iconBg, icon }: { value: string | number; label: string; sub: string; iconBg: string; icon: React.ReactNode }) {
  return (
    <div style={{ background: "white", borderRadius: "16px", border: "1px solid #E2E8F0", padding: "20px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 1px 3px rgba(15,23,42,.06)" }}>
      <div>
        <p style={{ fontSize: "28px", fontWeight: 700, color: "#0F172A", lineHeight: 1, margin: 0 }}>{value}</p>
        <p style={{ fontSize: "13px", fontWeight: 600, color: "#0F172A", marginTop: "5px", marginBottom: 0 }}>{label}</p>
        <p style={{ fontSize: "12px", color: "#94A3B8", marginTop: "2px", marginBottom: 0 }}>{sub}</p>
      </div>
      <div style={{ width: "44px", height: "44px", borderRadius: "12px", background: iconBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        {icon}
      </div>
    </div>
  );
}

export default function PropertiesGrid({ properties }: { properties: any[] }) {
  const router = useRouter();
  const showToast = useToast();
  const [localProperties, setLocalProperties] = useState(properties);
  const [modalState, setModalState] = useState<"create" | "edit" | null>(null);
  const [editingProperty, setEditingProperty] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [matchTarget, setMatchTarget] = useState<any>(null);
  const [filters, setFilters] = useState<PropertyFiltersState>(DEFAULT_FILTERS);
  const [sort, setSort] = useState("newest");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const [saveError, setSaveError] = useState("");

  useEffect(() => { setLocalProperties(properties); }, [properties]);
  useEffect(() => { setPage(1); }, [filters, sort]);

  const locations = useMemo(
    () => Array.from(new Set(localProperties.map((p) => p.location).filter(Boolean))).sort(),
    [localProperties]
  );

  // Stats
  const total = localProperties.length;
  const available = localProperties.filter(p => !p.status || p.status === "available").length;
  const underOffer = localProperties.filter(p => p.status === "under offer").length;
  const sold = localProperties.filter(p => p.status === "sold").length;
  const totalValue = localProperties.filter(p => p.status !== "sold").reduce((sum, p) => sum + (Number(p.price) || 0), 0);

  const filteredProperties = useMemo(() => {
    return localProperties.filter((p) => {
      const matchesSearch = !filters.search || [p.name, p.location, p.description].filter(Boolean).some((f) => String(f).toLowerCase().includes(filters.search.toLowerCase()));
      const matchesLocation = filters.location === "all" || p.location === filters.location;
      const matchesType = filters.propertyType === "all" || p.property_type === filters.propertyType;
      const matchesStatus = filters.status === "all" || p.status === filters.status;
      const matchesMinPrice = !filters.minPrice || (p.price ?? 0) >= Number(filters.minPrice);
      const matchesMaxPrice = !filters.maxPrice || (p.price ?? 0) <= Number(filters.maxPrice);
      const matchesMinSqm = !filters.minSqm || (p.square_meters ?? 0) >= Number(filters.minSqm);
      const matchesMaxSqm = !filters.maxSqm || (p.square_meters ?? 0) <= Number(filters.maxSqm);
      const matchesBeds = filters.minBeds === "0" || (p.bedrooms ?? 0) >= Number(filters.minBeds);
      const matchesBaths = filters.minBaths === "0" || (p.bathrooms ?? 0) >= Number(filters.minBaths);
      const matchesMinGarden = !filters.minGarden || (p.garden_size ?? 0) >= Number(filters.minGarden);
      const matchesMaxGarden = !filters.maxGarden || (p.garden_size ?? 0) <= Number(filters.maxGarden);
      const matchesEnergyLabel = filters.energyLabel === "all" || p.energy_label === filters.energyLabel;
      return matchesSearch && matchesLocation && matchesType && matchesStatus && matchesMinPrice && matchesMaxPrice && matchesMinSqm && matchesMaxSqm && matchesBeds && matchesBaths && matchesMinGarden && matchesMaxGarden && matchesEnergyLabel;
    });
  }, [localProperties, filters]);

  const sortedProperties = useMemo(() => {
    const arr = [...filteredProperties];
    if (sort === "oldest") return arr.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    if (sort === "price_asc") return arr.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    if (sort === "price_desc") return arr.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    return arr; // newest = default from server
  }, [filteredProperties, sort]);

  const totalPages = Math.ceil(sortedProperties.length / ITEMS_PER_PAGE);
  const paginatedProperties = sortedProperties.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  function openCreate() { setEditingProperty(null); setModalState("create"); }
  function openEdit(property: any) { if (String(property.id).startsWith("temp-")) return; setEditingProperty(property); setModalState("edit"); }

  async function handleSave(data: any) {
    setSaveError("");
    const wasEdit = modalState === "edit";
    const previousProperties = localProperties;
    if (wasEdit) {
      setLocalProperties((prev) => prev.map((p) => (p.id === editingProperty.id ? { ...editingProperty, ...data } : p)));
    } else {
      setLocalProperties((prev) => [{ id: `temp-${Date.now()}`, ...data }, ...prev]);
    }
    setModalState(null);
    const response = await fetch(wasEdit ? "/api/update-property" : "/api/new-property", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(wasEdit ? { propertyId: editingProperty.id, ...data } : data),
    });
    const result = await response.json();
    if (result.error) { setLocalProperties(previousProperties); setSaveError(`Failed to save property: ${result.error}`); return; }
    showToast(wasEdit ? "Property updated" : "Property added");
    router.refresh();
  }

  async function confirmDelete() {
    const id = deleteTarget.id;
    const previousProperties = localProperties;
    setDeleteTarget(null);
    setLocalProperties((prev) => prev.filter((p) => p.id !== id));
    const response = await fetch("/api/delete-property", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ propertyId: id }) });
    const result = await response.json();
    if (result.error) { setLocalProperties(previousProperties); setSaveError(`Failed to delete property: ${result.error}`); return; }
    showToast("Property deleted");
    router.refresh();
  }

  const formatValue = (n: number) =>
    n >= 1_000_000 ? `€${(n / 1_000_000).toFixed(2)}M` : `€${n.toLocaleString("en-IE")}`;

  return (
    <>
      {saveError && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", fontSize: "13px", borderRadius: "12px", padding: "12px 16px", marginBottom: "20px" }}>
          <span>{saveError}</span>
          <button onClick={() => setSaveError("")} style={{ color: "#EF4444", background: "none", border: "none", cursor: "pointer" }}>✕</button>
        </div>
      )}

      {/* Stats bar */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "14px", marginBottom: "24px" }}>
        <StatCard value={total} label="Total Properties" sub="All time" iconBg="#EFF6FF"
          icon={<svg style={{ width: "20px", height: "20px", color: "#3B82F6" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z" /></svg>}
        />
        <StatCard value={available} label="Available" sub="Active listings" iconBg="#ECFDF5"
          icon={<svg style={{ width: "20px", height: "20px", color: "#10B981" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
        />
        <StatCard value={underOffer} label="Under Offer" sub="Properties" iconBg="#FFFBEB"
          icon={<svg style={{ width: "20px", height: "20px", color: "#F59E0B" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
        />
        <StatCard value={sold} label="Sold" sub="Completed" iconBg="#F1F5F9"
          icon={<svg style={{ width: "20px", height: "20px", color: "#64748B" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
        />
        <StatCard value={formatValue(totalValue)} label="Total Value" sub="Active listings" iconBg="#F5F3FF"
          icon={<svg style={{ width: "20px", height: "20px", color: "#7C3AED" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" /></svg>}
        />
      </div>

      {/* Toolbar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
        <p style={{ fontSize: "14px", color: "#64748B", margin: 0 }}>
          {filteredProperties.length} {filteredProperties.length === 1 ? "property" : "properties"}
          {filteredProperties.length !== localProperties.length && ` of ${localProperties.length}`}
        </p>
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            onClick={openCreate}
            style={{ height: "40px", padding: "0 16px", borderRadius: "10px", background: "#10B981", color: "white", fontSize: "13px", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }}
          >
            <svg style={{ width: "14px", height: "14px" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
            Add Property
          </button>
        </div>
      </div>

      {/* Filters */}
      {localProperties.length > 0 && (
        <PropertyFilters
          filters={filters}
          onChange={setFilters}
          locations={locations}
          sort={sort}
          onSortChange={setSort}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
        />
      )}

      {/* Grid / Empty states */}
      {localProperties.length === 0 ? (
        <div style={{ background: "white", borderRadius: "16px", border: "2px dashed #E2E8F0", padding: "80px 0", textAlign: "center" }}>
          <p style={{ color: "#94A3B8", fontSize: "15px" }}>No properties yet.</p>
          <button onClick={openCreate} style={{ marginTop: "10px", color: "#10B981", fontWeight: 600, background: "none", border: "none", cursor: "pointer", fontSize: "14px" }}>Add your first property</button>
        </div>
      ) : sortedProperties.length === 0 ? (
        <div style={{ background: "white", borderRadius: "16px", border: "2px dashed #E2E8F0", padding: "80px 0", textAlign: "center" }}>
          <p style={{ color: "#94A3B8", fontSize: "15px" }}>No properties match your filters.</p>
          <button onClick={() => setFilters(DEFAULT_FILTERS)} style={{ marginTop: "10px", color: "#10B981", fontWeight: 600, background: "none", border: "none", cursor: "pointer", fontSize: "14px" }}>Clear filters</button>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: viewMode === "list" ? "1fr" : "repeat(2, 1fr)", gap: "20px" }}>
          {paginatedProperties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              onEdit={() => openEdit(property)}
              onDelete={() => !String(property.id).startsWith("temp-") && setDeleteTarget(property)}
              onMatch={() => !String(property.id).startsWith("temp-") && setMatchTarget(property)}
            />
          ))}
        </div>
      )}

      {/* Pagination footer */}
      {sortedProperties.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "28px" }}>
          <p style={{ fontSize: "13px", color: "#64748B", margin: 0 }}>
            Showing {Math.min((page - 1) * ITEMS_PER_PAGE + 1, sortedProperties.length)} to {Math.min(page * ITEMS_PER_PAGE, sortedProperties.length)} of {sortedProperties.length} properties
          </p>
          <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
            <button
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              style={{ width: "32px", height: "32px", borderRadius: "8px", border: "1px solid #E2E8F0", background: "white", cursor: page === 1 ? "not-allowed" : "pointer", opacity: page === 1 ? 0.4 : 1, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", color: "#475569" }}
            >‹</button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              const pageNum = i + 1;
              return (
                <button
                  key={pageNum}
                  onClick={() => setPage(pageNum)}
                  style={{ width: "32px", height: "32px", borderRadius: "8px", border: page === pageNum ? "none" : "1px solid #E2E8F0", background: page === pageNum ? "#0F172A" : "white", color: page === pageNum ? "white" : "#475569", cursor: "pointer", fontSize: "13px", fontWeight: page === pageNum ? 700 : 400, display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              disabled={page === totalPages || totalPages === 0}
              onClick={() => setPage(p => p + 1)}
              style={{ width: "32px", height: "32px", borderRadius: "8px", border: "1px solid #E2E8F0", background: "white", cursor: (page === totalPages || totalPages === 0) ? "not-allowed" : "pointer", opacity: (page === totalPages || totalPages === 0) ? 0.4 : 1, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", color: "#475569" }}
            >›</button>
          </div>
        </div>
      )}

      {matchTarget && <LeadMatchesModal property={matchTarget} onClose={() => setMatchTarget(null)} />}
      {modalState && <PropertyModal property={editingProperty} onSave={handleSave} onCancel={() => setModalState(null)} />}
      {deleteTarget && (
        <ConfirmModal
          title={`Delete ${deleteTarget.name}?`}
          message="This action cannot be undone. Leads referencing this property will keep the property name as plain text."
          confirmLabel="Delete"
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </>
  );
}
