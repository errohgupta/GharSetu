import Skeleton from "./Skeleton";

/** Skeleton that exactly matches a listing card shape */
export default function ListingSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card overflow-hidden">
          <Skeleton variant="rectangular" className="aspect-[16/10] w-full rounded-none" />
          <div className="p-4 space-y-3">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <div className="flex gap-1.5 pt-1">
              <Skeleton className="h-5 w-14 rounded-md" />
              <Skeleton className="h-5 w-14 rounded-md" />
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-navy-800/60">
              <div className="flex items-center gap-2">
                <Skeleton variant="circular" className="h-6 w-6" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="h-3 w-14" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
