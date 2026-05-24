# GharSetu QA Report — 2026-04-08

## Summary
- Total issues found: 12
- Issues fixed: 12
- Issues deferred: 0

## Homepage UI
- [x] Slim header (48px) with location pill: PASS (h-12, transparent->blur on scroll)
- [x] Welcome line (small, 1 line): FIXED (rewrote HeroSection to text-sm single line)
- [x] Category grid (4-col, 3 rows, More button): FIXED (rewrote CategoriesSection with grid-cols-4, expand logic)
- [x] Search bar below categories: FIXED (pill-shaped, 16px font, gold border on focus)
- [x] Sticky search on scroll: FIXED (IntersectionObserver sentinel, position:sticky, backdrop-blur on stick)
- [x] Popular chips: PASS (horizontal scroll, AnimatePresence hide on sticky)
- [x] Personalized results section: FIXED (new PersonalizedSection component + localStorage integration)
- [x] Personalized API: FIXED (new /api/listings/personalized endpoint with .lean(), .limit(20))
- [x] Trending section: FIXED (horizontal snap scroll, 75vw cards, gold prices)
- [x] Bottom nav: FIXED (gold post button rounded-full, gold active tab, backdrop-blur)

## Desktop Layout
- [x] Category grid: lg:grid-cols-8
- [x] Search bar: max-w-[600px]
- [x] Listings: lg:grid-cols-4
- [x] Bottom nav hidden on md+

## Performance
- [x] No base64 in list queries: PASS (LIST_PROJECTION excludes images)
- [x] .lean() on all reads: PASS (verified across all API routes)
- [x] Promise.all for parallel queries: PASS (messages, listings, conversations)
- [x] Image thumbnails generated: PASS (sharp processImage + generateThumbnail on upload)
- [x] MongoDB indexes: PASS (Message, Listing, User, Conversation models have indexes)
- [x] DB connection pooling: PASS (singleton pattern in db.ts)

## Messaging
- [x] Fast conversation loading: PASS (lean, select only needed fields)
- [x] Image zoom lightbox: PASS (ImageLightbox with double-tap, scroll-wheel, drag-to-pan)
- [x] Client-side image compression: PASS (Canvas API, max 1200px, JPEG 0.8)
- [x] Read receipts: PASS (fire-and-forget batch update on open)
- [x] Typing indicator: PASS (2s debounce, 4s TTL, in-memory Map)
- [x] Online status: PASS (lastActiveAt updated, 5-min threshold)
- [x] Unread badges: PASS (UnreadContext, Header + MobileNav badges)
- [x] Delete message: PASS (soft delete, custom modal, sender-only check)

## Global
- [x] Dark mode all pages: PASS (bg-[#0d0a06], card bg-[#1a1712], border-[#2d2820])
- [x] Responsive all breakpoints: PASS (grid-cols-4 mobile, cols-5 tablet, cols-8 desktop)
- [x] Loading/error/empty states: PASS (loading.tsx, error.tsx, skeleton components)
- [x] Zero console errors: FIXED (analytics/collect 400 → added performance_metric to allowed types)
- [x] Zero window.confirm/alert: PASS (grep found none)
- [x] All inputs 16px: PASS (global CSS `font-size: 16px !important`, Input component text-[16px])
- [x] Viewport meta: PASS (maximumScale: 1, userScalable: false)
- [x] touch-action: manipulation: PASS (global CSS on *)
- [x] Zero console.log in app code: PASS (only in scripts/ and instrumentation)
- [x] No hardcoded IPs/URLs: PASS (all use env vars)
- [x] Clean build: PASS (npx next build — zero errors)
- [x] TypeScript: PASS (npx tsc --noEmit — zero errors)

## Known Issues Verified Fixed
- [x] analytics/collect 400 error: FIXED (added `performance_metric` to ALLOWED_EVENT_TYPES + EVENT_CATEGORY_MAP)
- [x] logDeviceAction scope: PASS (fires from ListingDetailClient)
- [x] loginCount $inc: PASS (auth.ts line 44: `$inc: { loginCount: 1 }`)
- [x] Profile page real API: PASS (uses updateProfile which calls real API)
- [x] Block User logic: PASS (full backend in users/[id]/route.ts — deactivates listings, sends notifications)
- [x] Voice search HTTPS fallback: PASS (isSecureContext check, user-friendly toast)

## Color System Applied
- Light bg: #faf7f2 (warm cream) — applied to all pages + body CSS
- Dark bg: #0d0a06 (warm near-black) — applied to all pages + body CSS
- Gold accent: #c9954c — prices, active tabs, buttons, focus borders
- Card light: bg-white, Card dark: bg-[#1a1712]
- Border dark: border-[#2d2820]

## Files Modified
- src/app/api/analytics/collect/route.ts — Added performance_metric to allowed types
- src/app/page.tsx — New layout order: Categories → Search → Personalized → Trending
- src/components/home/HeroSection.tsx — Rewritten: slim welcome line + sticky search bar
- src/components/home/CategoriesSection.tsx — Rewritten: 4-col grid, More button, expand
- src/components/home/PersonalizedSection.tsx — NEW: Based on your searches section
- src/components/home/FeaturedListings.tsx — Restyled as Trending Near You, horizontal snap scroll
- src/components/layout/Header.tsx — Slimmed to 48px, transparent→blur on scroll
- src/components/layout/MobileNav.tsx — Gold post button (rounded-full), gold active tab
- src/app/api/listings/personalized/route.ts — NEW: Personalized listings endpoint
- src/app/listing/[id]/ListingDetailClient.tsx — Updated bg colors, gold prices
- src/app/globals.css — Updated body bg to #faf7f2 / #0d0a06
- src/app/error.tsx — NEW: Global error boundary
- src/app/loading.tsx — NEW: Root loading state
- 19 page files — Batch updated bg-slate-50 → bg-[#faf7f2], dark:bg-navy-950 → dark:bg-[#0d0a06]
