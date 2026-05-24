import Skeleton from "@/components/ui/Skeleton";

export default function ProfileLoading() {
  return (
    <div className="pt-20 pb-24 md:pb-12 min-h-screen bg-[#faf7f2] dark:bg-[#0d0a06]">
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Avatar + name */}
        <div className="card p-6 flex items-center gap-4">
          <Skeleton variant="circular" className="h-16 w-16" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-56" />
          </div>
        </div>
        {/* Form fields */}
        <div className="card p-6 space-y-4">
          <Skeleton className="h-4 w-20" />
          <Skeleton variant="rectangular" className="h-10 w-full rounded-xl" />
          <Skeleton className="h-4 w-20" />
          <Skeleton variant="rectangular" className="h-10 w-full rounded-xl" />
          <Skeleton className="h-4 w-20" />
          <Skeleton variant="rectangular" className="h-10 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
