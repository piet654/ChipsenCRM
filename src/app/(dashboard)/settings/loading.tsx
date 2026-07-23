import Skeleton from "@/components/ui/Skeleton";

export default function SettingsLoading() {
  return (
    <main className="flex-1 p-8 overflow-y-auto">
      <div className="mb-8">
        <Skeleton className="h-9 w-40 mb-3" />
        <Skeleton className="h-5 w-56" />
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm p-6 max-w-lg flex flex-col gap-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i}>
            <Skeleton className="h-4 w-24 mb-2" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
        <Skeleton className="h-10 w-32 rounded-xl" />
      </div>
    </main>
  );
}
