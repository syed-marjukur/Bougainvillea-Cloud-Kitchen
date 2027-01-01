import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { CACHE_TAGS } from '@/lib/constants';
import { verifyAdminUser } from '@/lib/supabase/server';

const ALLOWED_TAGS = [
  CACHE_TAGS.MENU,
  CACHE_TAGS.MENU_ITEMS,
  CACHE_TAGS.CATEGORIES,
  CACHE_TAGS.STORE_SETTINGS,
] as const;

const revalidateBodySchema = z.object({
  tags: z.array(z.enum(ALLOWED_TAGS)).min(1).max(4).optional(),
});

export async function POST(request: Request) {
  const auth = await verifyAdminUser();
  if (!auth.ok) {
    const status = auth.reason === 'forbidden' ? 403 : 401;
    return NextResponse.json(
      {
        ok: false,
        error:
          auth.reason === 'forbidden'
            ? 'Forbidden: admin access required.'
            : 'Unauthorized: admin sign-in required.',
      },
      { status }
    );
  }

  let rawBody: unknown = {};
  try {
    const text = await request.text();
    if (text.trim().length > 0) {
      rawBody = JSON.parse(text);
    }
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = revalidateBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? 'Invalid revalidation tags.',
      },
      { status: 400 }
    );
  }

  const tags = parsed.data.tags ?? [...ALLOWED_TAGS];
  for (const tag of tags) {
    revalidateTag(tag, 'max');
  }
  revalidatePath('/');

  return NextResponse.json({
    ok: true,
    revalidated: tags,
    at: new Date().toISOString(),
  });
}
