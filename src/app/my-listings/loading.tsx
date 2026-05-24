import ListingSkeleton from "@/components/ui/ListingSkeleton";

export default function MyListingsLoading() {
  return (
    <div className="pt-20 pb-24 md:pb-12 min-h-screen bg-[#faf7f2] dark:bg-[#0d0a06]">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="h-8 w-40 bg-slate-200 dark:bg-navy-800 rounded-xl mb-6 animate-pulse" />
        <ListingSkeleton count={6} />
      </div>
    </div>
  );
}
