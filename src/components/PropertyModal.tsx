"use client";

import { useState, useRef } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";

const TYPE_OPTIONS = ["House", "Apartment", "Condo", "Townhouse", "Land", "Commercial"];
const STATUS_OPTIONS = [
  { value: "available", label: "Available" },
  { value: "under offer", label: "Under Offer" },
  { value: "sold", label: "Sold" },
];
const ENERGY_LABEL_OPTIONS = ["A+++", "A++", "A+", "A", "B", "C", "D", "E", "F", "G"];

export default function PropertyModal({
  property,
  onSave,
  onCancel,
}: {
  property?: any;
  onSave: (data: any) => void;
  onCancel: () => void;
}) {
  const isEdit = !!property;
  const [name, setName] = useState(property?.name ?? "");
  const [price, setPrice] = useState(property?.price ? String(property.price) : "");
  const [propertyType, setPropertyType] = useState(property?.property_type ?? "House");
  const [bedrooms, setBedrooms] = useState(property?.bedrooms != null ? String(property.bedrooms) : "");
  const [bathrooms, setBathrooms] = useState(property?.bathrooms != null ? String(property.bathrooms) : "");
  const [status, setStatus] = useState(property?.status ?? "available");
  const [description, setDescription] = useState(property?.description ?? "");
  const [location, setLocation] = useState(property?.location ?? "");
  const [squareMeters, setSquareMeters] = useState(property?.square_meters != null ? String(property.square_meters) : "");
  const [gardenSize, setGardenSize] = useState(property?.garden_size != null ? String(property.garden_size) : "");
  const [energyLabel, setEnergyLabel] = useState(property?.energy_label ?? "");
  const [images, setImages] = useState<string[]>(property?.image_urls ?? []);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderId = useState(() => property?.id ?? crypto.randomUUID())[0];

  function digitsOnly(e: React.KeyboardEvent<HTMLInputElement>) {
    if (
      ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Enter", "Escape", "Home", "End"].includes(e.key) ||
      e.ctrlKey || e.metaKey
    ) return;
    if (!/^[0-9]$/.test(e.key)) e.preventDefault();
  }

  async function handlePhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setUploading(true);
    const supabase = createSupabaseBrowserClient();

    const uploaded: string[] = [];
    for (const file of files) {
      const path = `${folderId}/${Date.now()}-${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from("property-images")
        .upload(path, file, { upsert: true });
      if (!uploadError) {
        const { data: { publicUrl } } = supabase.storage.from("property-images").getPublicUrl(path);
        uploaded.push(publicUrl);
      }
    }

    setImages((prev) => [...prev, ...uploaded]);
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function removeImage(url: string) {
    setImages((prev) => prev.filter((u) => u !== url));
  }

  async function handleSave() {
    if (!name.trim()) {
      setError("Property name is required.");
      return;
    }
    setSaving(true);
    await onSave({
      name: name.trim(),
      price: price ? Number(price) : null,
      property_type: propertyType,
      bedrooms: bedrooms ? Number(bedrooms) : null,
      bathrooms: bathrooms ? Number(bathrooms) : null,
      status,
      description: description.trim() || null,
      location: location.trim() || null,
      square_meters: squareMeters ? Number(squareMeters) : null,
      garden_size: gardenSize ? Number(gardenSize) : null,
      energy_label: energyLabel || null,
      image_urls: images,
    });
    setSaving(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-modal-backdrop" onClick={onCancel} />

      <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-8 max-h-[90vh] overflow-y-auto animate-modal-panel">
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-6">
          {isEdit ? "Edit Property" : "Add Property"}
        </h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Name</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Oakwood Residence, 12 Main St"
              className="w-full border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Location</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Amsterdam, Centrum"
              className="w-full border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Price</label>
              <div className="flex items-center gap-1.5 border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-xl px-4 py-2.5 focus-within:ring-2 focus-within:ring-teal-500">
                <span className="text-slate-400 dark:text-slate-500">€</span>
                <input
                  value={price}
                  onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))}
                  onKeyDown={digitsOnly}
                  inputMode="numeric"
                  placeholder="450000"
                  className="w-full bg-transparent outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Type</label>
              <select
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value)}
                className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-teal-500 bg-white dark:bg-gray-900"
              >
                {TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Bedrooms</label>
              <input
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value.replace(/\D/g, ""))}
                onKeyDown={digitsOnly}
                inputMode="numeric"
                placeholder="3"
                className="w-full border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Bathrooms</label>
              <input
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value.replace(/\D/g, ""))}
                onKeyDown={digitsOnly}
                inputMode="numeric"
                placeholder="2"
                className="w-full border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Square Meters</label>
              <div className="flex items-center gap-1.5 border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-xl px-4 py-2.5 focus-within:ring-2 focus-within:ring-teal-500">
                <input
                  value={squareMeters}
                  onChange={(e) => setSquareMeters(e.target.value.replace(/\D/g, ""))}
                  onKeyDown={digitsOnly}
                  inputMode="numeric"
                  placeholder="120"
                  className="w-full bg-transparent outline-none"
                />
                <span className="text-slate-400 dark:text-slate-500 text-sm">m²</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-teal-500 bg-white dark:bg-gray-900"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Garden Size</label>
              <div className="flex items-center gap-1.5 border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-xl px-4 py-2.5 focus-within:ring-2 focus-within:ring-teal-500">
                <input
                  value={gardenSize}
                  onChange={(e) => setGardenSize(e.target.value.replace(/\D/g, ""))}
                  onKeyDown={digitsOnly}
                  inputMode="numeric"
                  placeholder="50"
                  className="w-full bg-transparent outline-none"
                />
                <span className="text-slate-400 dark:text-slate-500 text-sm">m²</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Energy Label</label>
              <select
                value={energyLabel}
                onChange={(e) => setEnergyLabel(e.target.value)}
                className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-teal-500 bg-white dark:bg-gray-900"
              >
                <option value="">Not set</option>
                {ENERGY_LABEL_OPTIONS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Photos</label>
            <div className="flex flex-wrap gap-3">
              {images.map((url) => (
                <div key={url} className="relative w-20 h-20 rounded-xl overflow-hidden group">
                  <img src={url} alt="Property photo" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(url)}
                    aria-label="Remove photo"
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                  >
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                aria-label="Upload photos"
                className="w-20 h-20 rounded-xl border-2 border-dashed border-slate-300 hover:border-teal-400 flex items-center justify-center text-slate-400 dark:text-slate-500 hover:text-teal-500 transition disabled:opacity-50"
              >
                {uploading ? (
                  <span className="text-xs">...</span>
                ) : (
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoSelect}
                className="hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional notes about the property..."
              rows={3}
              className="w-full border border-slate-200 dark:border-slate-600 dark:bg-gray-900 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-teal-500 resize-none"
            />
          </div>
        </div>

        {error && <p className="text-sm text-red-600 mt-4">{error}</p>}

        <div className="flex gap-3 mt-8">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 font-medium hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-500 text-white font-medium hover:bg-emerald-600 transition disabled:opacity-50"
          >
            {saving ? "Saving..." : isEdit ? "Save Changes" : "Add Property"}
          </button>
        </div>
      </div>
    </div>
  );
}

