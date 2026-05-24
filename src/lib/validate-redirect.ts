/**
 * Validates callback URLs to prevent open redirect attacks.
 * Only allows relative paths within the application.
 */

export function isValidCallbackUrl(url: string | null, basePath: string = ''): boolean {
  if (!url) return false;

  try {
    const parsed = new URL(url, 'http://localhost');
    // Must be same-origin (relative path)
    if (parsed.origin !== 'http://localhost') return false;
    // Must start with basePath if configured
    if (basePath && !parsed.pathname.startsWith(basePath)) return false;
    // Block double-slash tricks
    if (parsed.pathname.includes('//')) return false;
    return true;
  } catch {
    return false;
  }
}

export function getSafeCallbackUrl(
  url: string | null,
  basePath: string = '',
  fallback: string = '/'
): string {
  return isValidCallbackUrl(url, basePath) ? url! : (basePath + fallback);
}
