'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import type { ActionResult } from '@/lib/actions/types';
import {
  getAdminAllowlistIds,
  isSupabaseConfigured,
} from '@/lib/supabase/config';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const signInSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export async function signInAdminAction(input: {
  email: string;
  password: string;
}): Promise<ActionResult<{ email: string }>> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error:
        'Supabase is not configured yet. Configure environment variables to enable admin sign-in.',
    };
  }

  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid login details.',
    };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data.user) {
      return {
        ok: false,
        error: error?.message ?? 'Invalid email or password.',
      };
    }

    const allowlist = getAdminAllowlistIds();
    const isAllowlisted = allowlist.includes(data.user.id);

    let isRpcAdmin = false;
    try {
      const { data: rpcData, error: rpcError } = await supabase.rpc('is_admin');
      if (!rpcError && rpcData === true) {
        isRpcAdmin = true;
      }
    } catch {
      isRpcAdmin = false;
    }

    if (!isRpcAdmin && !isAllowlisted) {
      await supabase.auth.signOut();
      return {
        ok: false,
        error: 'This account does not have admin access for the kitchen.',
      };
    }

    return {
      ok: true,
      data: { email: data.user.email ?? parsed.data.email },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Unable to sign in right now.',
    };
  }
}

export async function signOutAdminAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      await supabase.auth.signOut();
    } catch {
      // Proceed to login redirect even if signOut fails.
    }
  }
  redirect('/admin/login');
}
