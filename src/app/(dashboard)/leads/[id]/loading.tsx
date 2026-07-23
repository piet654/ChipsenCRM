import Skeleton from "@/components/ui/Skeleton";

export default function LeadDetailLoading() {
  return (
    <main className="flex-1 overflow-y-auto bg-white dark:bg-slate-950 p-10">
      <Skeleton className="h-5 w-32 mb-8" />

      <div className="flex items-center justify-between mb-8">
        <div>
          <Skeleton className="h-9 w-56 mb-3" />
          <Skeleton className="h-5 w-40" />
        </div>
        <Skeleton className="h-10 w-32 rounded-xl" />
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 flex flex-col gap-6">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-6">
            <Skeleton className="h-5 w-32 mb-4" />
            <div className="grid grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-6">
            <Skeleton className="h-5 w-32 mb-4" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-6">
            <Skeleton className="h-5 w-32 mb-4" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </div>
    </main>
  );
}
