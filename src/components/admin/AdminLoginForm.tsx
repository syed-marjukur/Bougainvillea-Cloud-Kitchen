'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ChefHat,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import { signInAdminAction } from '@/lib/actions/auth';
import { useToast } from '@/components/ui/ToastProvider';

interface AdminLoginFormProps {
  isConfigured: boolean;
}

export function AdminLoginForm({ isConfigured }: AdminLoginFormProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!isConfigured) {
      setError('Supabase environment variables are not configured yet.');
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signInAdminAction({
        email: trimmedEmail,
        password,
      });

      if (!result.ok) {
        setError(result.error || 'Invalid email or password. Please try again.');
        return;
      }

      showToast('Signed in to Kitchen Admin.', 'success');
      router.replace('/admin');
      router.refresh();
    } catch {
      setError('Could not reach the server. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col justify-center px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-md space-y-5">
        {!isConfigured && (
          <div
            data-testid="supabase-missing-banner"
            role="status"
            className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <div className="space-y-2">
                <p className="font-semibold text-amber-950">Supabase setup pending (local dev mode)</p>
                <p className="text-xs leading-relaxed text-amber-900">
                  Add <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>{' '}
                  (or <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>) to{' '}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.local</code> to enable live admin sign-in.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-0.5">
                  <Link
                    href="/admin?demo=1"
                    className="inline-flex min-h-[44px] items-center rounded-xl border border-amber-400 bg-white px-3.5 text-xs font-semibold text-amber-950 transition hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]"
                  >
                    Preview read-only demo
                  </Link>
                  <Link
                    href="/"
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[#0A3B2C] underline underline-offset-4 hover:text-[#B81462]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Storefront Menu
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        <section className="overflow-hidden rounded-3xl border border-[#E5DAC2] bg-[#FFFDF7] shadow-[0_12px_36px_rgba(10,59,44,0.08)]">
          <div className="bg-[#0A3B2C] px-6 py-6 text-center text-white">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DE1F7B] text-white shadow-md">
              <ChefHat className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="font-display text-2xl leading-tight tracking-wide text-[#F6D251]">
              Bougainvillea
            </p>
            <h1 className="mt-1 text-lg font-bold tracking-tight text-white">
              Kitchen Admin
            </h1>
            <p className="mt-1 text-xs text-white/80">
              Manage dishes, prices, availability &amp; store hours
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 p-6" noValidate>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="block text-sm font-semibold text-[#1E2622]"
              >
                Email address
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A554E]"
                  aria-hidden="true"
                />
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting || !isConfigured}
                  placeholder="owner@example.com"
                  className="min-h-[48px] w-full rounded-xl border border-[#E5DAC2] bg-white pl-10 pr-4 text-base text-[#1E2622] placeholder:text-[#4A554E]/60 transition focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20 disabled:cursor-not-allowed disabled:bg-[#F3E9D2]/60"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block text-sm font-semibold text-[#1E2622]"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A554E]"
                  aria-hidden="true"
                />
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting || !isConfigured}
                  placeholder="Enter your password"
                  className="min-h-[48px] w-full rounded-xl border border-[#E5DAC2] bg-white pl-10 pr-12 text-base text-[#1E2622] placeholder:text-[#4A554E]/60 transition focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20 disabled:cursor-not-allowed disabled:bg-[#F3E9D2]/60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={submitting || !isConfigured}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#4A554E] transition hover:bg-[#F3E9D2] hover:text-[#0A3B2C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C] disabled:opacity-50"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !isConfigured}
              className="mt-2 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#DE1F7B] px-4 text-base font-bold text-white shadow-sm transition hover:bg-[#B81462] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  Signing in...
                </>
              ) : (
                'Sign In to Kitchen Admin'
              )}
            </button>

            <p className="pt-1 text-center text-xs text-[#4A554E]">
              Kitchen owner access only.
            </p>
          </form>
        </section>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-[#0A3B2C] transition hover:bg-[#F3E9D2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Bougainvillea Menu
          </Link>
        </div>
      </div>
    </main>
  );
}
