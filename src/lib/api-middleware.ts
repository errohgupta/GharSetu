import { auth } from '@/lib/auth';
import { unauthorized, fail } from '@/lib/api-response';

/**
 * Require authenticated admin session.
 * Returns the session on success, or a Response on failure.
 */
export async function requireAdmin() {
  const session = await auth();
  if (!session?.user) return unauthorized();
  if ((session.user as any).role !== 'admin') return fail('Admin access required', 403);
  return session;
}

/**
 * Require authenticated user session.
 * Returns the session on success, or a Response on failure.
 */
export async function requireAuth() {
  const session = await auth();
  if (!session?.user) return unauthorized();
  return session;
}
