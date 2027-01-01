import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createAnonSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
};

export async function GET() {
  const timestamp = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: true, mode: 'mock', timestamp },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const supabase = createAnonSupabaseClient();
    const { error } = await supabase
      .from('store_settings')
      .select('id')
      .eq('id', 1)
      .limit(1)
      .abortSignal(controller.signal);

    if (error) {
      return NextResponse.json(
        {
          ok: false,
          mode: 'live',
          error: error.message,
          timestamp,
        },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      { ok: true, mode: 'live', timestamp },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        mode: 'live',
        error: err instanceof Error ? err.message : 'Database health check failed.',
        timestamp,
      },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
