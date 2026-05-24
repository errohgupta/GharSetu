import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#faf7f2] dark:bg-[#0d0a06] px-4">
      <div className="text-center max-w-md">
        <p className="text-[80px] font-bold text-accent-500/20 leading-none">404</p>
        <h1 className="mt-4 text-h2 font-bold text-navy-900 dark:text-white">
          Page Not Found
        </h1>
        <p className="mt-3 text-body-sm text-slate-500 dark:text-slate-400">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-8 flex gap-3 justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-body-sm font-semibold transition-colors"
          >
            Go Home
          </Link>
          <Link
            href="/search"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-navy-700 dark:text-navy-200 text-body-sm font-medium transition-colors"
          >
            Browse Listings
          </Link>
        </div>
      </div>
    </div>
  );
}
