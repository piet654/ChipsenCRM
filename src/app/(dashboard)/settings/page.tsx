import SettingsForm from "@/components/SettingsForm";

export default function SettingsPage() {
  return (
    <main className="flex-1 overflow-hidden flex flex-col" style={{ background: "#F8FAFC", minHeight: 0 }}>
      <SettingsForm />
    </main>
  );
}
