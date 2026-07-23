/**
 * Server-side input sanitization.
 * Supabase's query builder uses parameterized queries so SQL injection
 * through .eq()/.ilike() etc. is already prevented at the driver level.
 * These utilities add an extra layer of defense in depth.
 */

const MAX_SEARCH_LENGTH = 200;

// Characters that have special meaning in PostgREST filter syntax or SQL
const DANGEROUS_PATTERN = /[;'"\\`\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g;

/**
 * Sanitize a freetext search string.
 * - Trims whitespace
 * - Removes dangerous characters
 * - Enforces max length
 */
export function sanitizeSearch(input: unknown): string {
  if (typeof input !== "string") return "";
  return input
    .trim()
    .slice(0, MAX_SEARCH_LENGTH)
    .replace(DANGEROUS_PATTERN, "");
}

/**
 * Sanitize a filter value that must exactly match an enum/known value.
 * Only allows alphanumeric, spaces, hyphens and underscores.
 */
export function sanitizeEnum(input: unknown, allowed: string[]): string {
  if (typeof input !== "string") return "";
  const clean = input.trim().toLowerCase();
  return allowed.includes(clean) ? clean : "";
}

/**
 * Sanitize a UUID string.
 */
export function sanitizeId(input: unknown): string {
  if (typeof input !== "string") return "";
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return UUID.test(input.trim()) ? input.trim() : "";
}

/**
 * Sanitize an email address.
 */
export function sanitizeEmail(input: unknown): string {
  if (typeof input !== "string") return "";
  const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
  const clean = input.trim().toLowerCase().slice(0, 320);
  return EMAIL.test(clean) ? clean : "";
}

/**
 * Strip any characters that could interfere with PostgREST .or() syntax.
 * Used when building filter strings like `name.ilike.%value%`.
 */
export function sanitizeForOrFilter(input: string): string {
  // Remove parentheses, commas, dots and other PostgREST meta chars
  return input.replace(/[(),.\[\]{}|&!]/g, "").slice(0, MAX_SEARCH_LENGTH);
}
