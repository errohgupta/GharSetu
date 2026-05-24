import Skeleton from "@/components/ui/Skeleton";

export default function PostAdLoading() {
  return (
    <div className="pt-20 pb-24 md:pb-12 min-h-screen bg-[#faf7f2] dark:bg-[#0d0a06]">
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="card p-6 space-y-4">
          <Skeleton className="h-4 w-20" />
          <Skeleton variant="rectangular" className="h-10 w-full rounded-xl" />
          <Skeleton className="h-4 w-28" />
          <Skeleton variant="rectangular" className="h-24 w-full rounded-xl" />
          <Skeleton className="h-4 w-16" />
          <Skeleton variant="rectangular" className="h-10 w-full rounded-xl" />
        </div>
        <div className="card p-6 space-y-4">
          <Skeleton className="h-4 w-24" />
          <div className="grid grid-cols-3 gap-3">
            <Skeleton variant="rectangular" className="aspect-square rounded-xl" />
            <Skeleton variant="rectangular" className="aspect-square rounded-xl" />
            <Skeleton variant="rectangular" className="aspect-square rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
