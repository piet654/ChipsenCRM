import Skeleton from "@/components/ui/Skeleton";

export default function PipelineLoading() {
  return (
    <main className="flex-1 flex flex-col p-8 overflow-hidden">
      <div className="mb-6">
        <Skeleton className="h-8 w-32 mb-3" />
        <Skeleton className="h-4 w-72" />
      </div>

      <div className="flex-1 flex gap-4 overflow-hidden">
        {Array.from({ length: 5 }).map((_, col) => (
          <div key={col} className="flex-1 min-w-[220px] bg-slate-100 dark:bg-slate-700 rounded-2xl p-3">
            <Skeleton className="h-4 w-20 mb-4" />
            <div className="flex flex-col gap-3">
              {Array.from({ length: 3 }).map((_, card) => (
                <div key={card} className="bg-white dark:bg-gray-900 rounded-xl p-4 shadow-sm">
                  <Skeleton className="h-4 w-3/4 mb-2" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
