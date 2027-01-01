import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import {
  getAdminAllowlistIds,
  getSupabasePublicKey,
  getSupabaseUrl,
  isSupabaseConfigured,
} from '@/lib/supabase/config';

function copyCookies(from: NextResponse, to: NextResponse): NextResponse {
  for (const cookie of from.cookies.getAll()) {
    to.cookies.set(cookie);
  }
  return to;
}

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const isLoginRoute = pathname === '/admin/login';

  if (!isSupabaseConfigured()) {
    if (isLoginRoute || searchParams.get('demo') === '1') {
      return NextResponse.next();
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/admin/login';
    loginUrl.search = '';
    return NextResponse.redirect(loginUrl);
  }

  let supabaseResponse = NextResponse.next({ request });

  const url = getSupabaseUrl()!;
  const key = getSupabasePublicKey()!;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        supabaseResponse = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          supabaseResponse.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isLoginRoute) {
    if (user) {
      let isAdmin = getAdminAllowlistIds().includes(user.id);
      if (!isAdmin) {
        const { data } = await supabase.rpc('is_admin');
        isAdmin = data === true;
      }
      if (isAdmin) {
        const adminUrl = request.nextUrl.clone();
        adminUrl.pathname = '/admin';
        adminUrl.search = '';
        return copyCookies(supabaseResponse, NextResponse.redirect(adminUrl));
      }
    }
    return supabaseResponse;
  }

  if (!user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/admin/login';
    loginUrl.search = '';
    return copyCookies(supabaseResponse, NextResponse.redirect(loginUrl));
  }

  return supabaseResponse;
}

export const config = {
  matcher: ['/admin/:path*'],
};
