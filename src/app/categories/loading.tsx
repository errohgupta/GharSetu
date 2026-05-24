import Skeleton from "@/components/ui/Skeleton";

export default function CategoriesLoading() {
  return (
    <div className="pt-24 pb-24 md:pb-12 min-h-screen bg-[#faf7f2] dark:bg-[#0d0a06]">
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-10">
          <Skeleton className="h-6 w-32 mx-auto mb-4 rounded-full" />
          <Skeleton className="h-10 w-64 mx-auto mb-3" />
          <Skeleton className="h-5 w-80 mx-auto" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} variant="rectangular" className="h-[160px] rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
