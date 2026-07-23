export default function DemoModeBadge() {
  return (
    <div
      className="fixed top-3 right-3 z-50 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-semibold shadow-sm"
      title="You're viewing Chipsen with sample data — no account or setup required. Changes aren't saved."
    >
      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
      Demo Mode — sample data
    </div>
  );
}
