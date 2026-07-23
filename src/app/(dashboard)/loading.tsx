import Skeleton from "@/components/ui/Skeleton";

export default function DashboardLoading() {
  return (
    <main className="flex-1 p-8 overflow-y-auto">
      <div className="mb-8">
        <Skeleton className="h-9 w-72 mb-3" />
        <Skeleton className="h-5 w-96" />
      </div>

      <div className="grid grid-cols-4 gap-6 mb-8">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-md">
            <Skeleton className="h-4 w-24 mb-3" />
            <Skeleton className="h-8 w-16" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-4 gap-4 mb-8">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-md">
            <Skeleton className="w-10 h-10 rounded-xl flex-shrink-0" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>

      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm p-6 mb-8">
          <Skeleton className="h-5 w-40 mb-4" />
          <div className="flex flex-col gap-4">
            {Array.from({ length: 3 }).map((_, j) => (
              <div key={j} className="flex items-center gap-4 py-1">
                <Skeleton className="w-14 h-14 rounded-xl flex-shrink-0" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-1/3 mb-2" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </main>
  );
}
