import Skeleton from "./Skeleton";

/** Skeleton matching the categories grid cards */
export default function CategorySkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={`rounded-2xl border p-6 ${
            i === 0
              ? "sm:col-span-2 bg-navy-900/20 dark:bg-navy-800/30 border-navy-200/60 dark:border-navy-700/50"
              : "bg-white dark:bg-navy-800/30 border-slate-200/60 dark:border-navy-700/50"
          }`}
        >
          <Skeleton variant="rectangular" className="w-14 h-14 rounded-xl mb-4" />
          <Skeleton className="h-5 w-3/4 mb-2" />
          <Skeleton className="h-4 w-1/2 mb-3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      ))}
    </div>
  );
}
