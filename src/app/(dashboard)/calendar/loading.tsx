import Skeleton from "@/components/ui/Skeleton";

export default function CalendarLoading() {
  return (
    <main className="flex-1 p-8 overflow-y-auto">
      <div className="mb-8">
        <Skeleton className="h-9 w-40 mb-3" />
        <Skeleton className="h-5 w-80" />
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-40 rounded-xl" />
        </div>
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: 35 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>
      </div>
    </main>
  );
}
