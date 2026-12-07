import { cookies } from 'next/headers';
import { SESSION_COOKIE, VIEW_AS_COOKIE } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST() {
  const cookieStore = cookies();
  cookieStore.delete(SESSION_COOKIE);
  cookieStore.delete(VIEW_AS_COOKIE);
  return Response.json({ ok: true });
}
