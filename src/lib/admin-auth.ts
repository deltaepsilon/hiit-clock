import type { NextRequest } from 'next/server';

export const ADMIN_EMAILS = ['christopher.esplin@gmail.com'] as const;

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase() as (typeof ADMIN_EMAILS)[number]);
}

export interface VerifiedAdmin {
  uid: string;
  email: string;
}

/**
 * Verifies a Firebase ID token from the Authorization: Bearer <token> header
 * via Google Identity Toolkit and checks that the verified email is an admin.
 */
export async function verifyAdminRequest(request: NextRequest): Promise<VerifiedAdmin | null> {
  const authHeader = request.headers.get('authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const idToken = match?.[1]?.trim();
  if (!idToken) return null;

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId || !user.email) return null;
    if (!isAdminEmail(user.email)) return null;
    return { uid: user.localId, email: user.email };
  } catch {
    return null;
  }
}
