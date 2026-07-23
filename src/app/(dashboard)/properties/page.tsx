import { getProperties } from "@/lib/data/properties";
import PropertiesGrid from "@/components/PropertiesGrid";

export default async function PropertiesPage() {
  let properties, error: Error | null = null;
  try {
    properties = await getProperties();
  } catch (err) {
    error = err instanceof Error ? err : new Error("Unknown error");
  }

  return (
    <main className="flex-1 overflow-y-auto" style={{ background: "#F8FAFC", padding: "32px" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "24px" }}>
        <div>
          <h1 style={{ fontSize: "40px", fontWeight: 700, letterSpacing: "-0.02em", color: "#0F172A", lineHeight: 1, margin: 0 }}>
            Properties
          </h1>
          <p style={{ fontSize: "15px", color: "#64748B", marginTop: "6px", marginBottom: 0 }}>
            Manage and market your property listings
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Couldn&apos;t load properties: {error.message}
        </div>
      )}

      <PropertiesGrid properties={properties ?? []} />
    </main>
  );
}
