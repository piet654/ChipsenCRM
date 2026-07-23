import Skeleton from "@/components/ui/Skeleton";

export default function AnalyticsLoading() {
  return (
    <main className="flex-1 p-8 overflow-y-auto">
      <div className="mb-8">
        <Skeleton className="h-9 w-44 mb-3" />
        <Skeleton className="h-5 w-72" />
      </div>

      <div className="grid grid-cols-4 gap-6 mb-8">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-md">
            <Skeleton className="h-4 w-24 mb-3" />
            <Skeleton className="h-8 w-16" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm p-6">
            <Skeleton className="h-5 w-40 mb-4" />
            <Skeleton className="h-56 w-full" />
          </div>
        ))}
      </div>
    </main>
  );
}
