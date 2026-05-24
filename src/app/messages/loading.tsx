import Skeleton from "@/components/ui/Skeleton";

export default function MessagesLoading() {
  return (
    <div className="pt-20 pb-24 md:pb-12 min-h-screen bg-[#faf7f2] dark:bg-[#0d0a06]">
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="card flex items-center gap-3 p-4">
            <Skeleton variant="circular" className="h-12 w-12 shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-2/3" />
            </div>
            <Skeleton className="h-3 w-12" />
          </div>
        ))}
      </div>
    </div>
  );
}
