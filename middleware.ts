import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Protects every /api/business/* route.
 *
 * The Business Center API used to be open to anyone who knew the URL (it used
 * the public anon key with no auth check). Now each request must carry the
 * signed-in user's Supabase access token as `Authorization: Bearer <token>`,
 * and that user's profile must have role admin/superadmin.
 *
 * The routes themselves use the service role key (server-only), which is what
 * lets RLS stay enabled on the business tables with no public policies.
 */
export const config = {
  matcher: ['/api/business/:path*', '/:short([a-z0-9])', '/:short([a-z0-9])/'],
};

const INTERNAL_UTM_SOURCES = new Set([
  'homepage',
  'resume_score',
  'dashboard',
  'ats_checker',
  'deep_link',
  'quiz',
]);

// HeyCatch short links used to land on /?utm_source=heycatch&utm_campaign=<letter>.
// Next.js then merged the inbound query on top of that destination, which
// replaced a real utm_source/utm_campaign (for example linkedin /
// apply-assistant-launch) with the internal heycatch stamp.
function shortLinkRedirect(request: NextRequest) {
  const match = request.nextUrl.pathname.match(/^\/([a-z0-9])\/?$/);
  if (!match) return null;

  const incoming = request.nextUrl.searchParams;
  const dest = request.nextUrl.clone();
  dest.pathname = '/';

  const existingSource = (incoming.get('utm_source') || '').trim();
  const keepExternal =
    !!existingSource &&
    existingSource.toLowerCase() !== 'heycatch' &&
    !INTERNAL_UTM_SOURCES.has(existingSource.toLowerCase());

  if (keepExternal) {
    dest.search = request.nextUrl.search;
    return NextResponse.redirect(dest, 307);
  }

  dest.search = '';
  incoming.forEach((value, key) => {
    if (key === 'utm_source' || key === 'utm_medium' || key === 'utm_campaign') return;
    dest.searchParams.set(key, value);
  });
  dest.searchParams.set('utm_source', 'heycatch');
  dest.searchParams.set('utm_campaign', match[1]);
  return NextResponse.redirect(dest, 307);
}

function deny(status: number, message: string) {
  return NextResponse.json({ error: message }, { status });
}

export async function middleware(request: NextRequest) {
  const shortLink = shortLinkRedirect(request);
  if (shortLink) return shortLink;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return deny(500, 'Server misconfigured');

  const header = request.headers.get('authorization') || '';
  const token = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
  if (!token) return deny(401, 'Authentication required');

  // 1. Validate the token with Supabase Auth.
  const userRes = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!userRes.ok) return deny(401, 'Invalid or expired session');
  const user = await userRes.json();
  if (!user?.id) return deny(401, 'Invalid or expired session');

  // 2. Check the role server-side (service role bypasses RLS on profiles).
  const profRes = await fetch(
    `${url}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role`,
    {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      cache: 'no-store',
    }
  );
  if (!profRes.ok) return deny(403, 'Unable to verify role');
  const rows = await profRes.json();
  const role = rows?.[0]?.role;
  if (role !== 'admin' && role !== 'superadmin') return deny(403, 'Admin access required');

  return NextResponse.next();
}
