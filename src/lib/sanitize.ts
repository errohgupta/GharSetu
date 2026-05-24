/**
 * Input sanitization — strips dangerous HTML/script content.
 *
 * We intentionally avoid heavyweight libraries; this is a classifieds
 * app where all text is rendered via React (which auto-escapes), so
 * we only need to strip actual HTML tags and control characters
 * before persisting to the DB.
 */

/** Strip HTML tags and collapse whitespace */
export function sanitizeText(input: string): string {
  return input
    // Remove HTML tags
    .replace(/<[^>]*>/g, "")
    // Remove null bytes and other control chars (keep \n \r \t)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    // Collapse multiple spaces (but keep newlines)
    .replace(/[^\S\n]+/g, " ")
    .trim();
}

/** Strict sanitize: single line, no HTML, no newlines */
export function sanitizeLine(input: string): string {
  return sanitizeText(input).replace(/[\r\n]+/g, " ").trim();
}

/** Sanitize email — lowercase, trim, basic format */
export function sanitizeEmail(input: string): string {
  return input.toLowerCase().trim().slice(0, 254);
}

/** Sanitize phone — keep digits, +, spaces, hyphens only */
export function sanitizePhone(input: string): string {
  return input.replace(/[^\d+\s\-()]/g, "").trim().slice(0, 20);
}

/** Clamp a number between min and max */
export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Ensure a string doesn't exceed maxLength */
export function truncate(input: string, maxLength: number): string {
  if (input.length <= maxLength) return input;
  return input.slice(0, maxLength);
}
