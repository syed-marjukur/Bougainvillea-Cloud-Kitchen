'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ChefHat,
  ExternalLink,
  FolderKanban,
  Loader2,
  LogOut,
  Power,
  Settings,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import type { Category, MenuItem, StoreSettings } from '@/types/database';
import { signOutAdminAction } from '@/lib/actions/auth';
import {
  toggleForceClosedAction,
  toggleSundayOverrideAction,
} from '@/lib/actions/settings';
import { useToast } from '@/components/ui/ToastProvider';
import { CategoryManager } from './CategoryManager';
import { MenuManager } from './MenuManager';
import { StoreSettingsPanel } from './StoreSettingsPanel';
import { cn } from '@/lib/utils';

interface AdminDashboardData {
  categories: Category[];
  items: MenuItem[];
  settings: StoreSettings;
  isMockMode: boolean;
  adminEmail: string | null;
}

interface AdminDashboardProps {
  initialData: AdminDashboardData;
}

type AdminTab = 'menu' | 'categories' | 'settings';

export function AdminDashboard({ initialData }: AdminDashboardProps) {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>('menu');
  const [categories, setCategories] = useState<Category[]>(
    initialData.categories
  );
  const [items, setItems] = useState<MenuItem[]>(initialData.items);
  const [settings, setSettings] = useState<StoreSettings>(initialData.settings);

  function handleCategoryDeleted(deletedId: string, movedToId?: string) {
    setCategories((prev) => prev.filter((c) => c.id !== deletedId));
    if (movedToId) {
      setItems((prev) =>
        prev.map((item) =>
          item.category_id === deletedId
            ? { ...item, category_id: movedToId }
            : item
        )
      );
    }
  }

  const [togglingForceClosed, setTogglingForceClosed] = useState(false);
  const [togglingSunday, setTogglingSunday] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const isMockMode = initialData.isMockMode;
  const isClosedOverride = settings.force_closed;

  async function handleToggleForceClosed() {
    if (isMockMode) {
      showToast('Read-only demo mode. Connect Supabase to pause or open orders.', 'warning');
      return;
    }
    if (togglingForceClosed) return;

    const prevSettings = settings;
    const nextClosed = !settings.force_closed;

    setSettings({ ...settings, force_closed: nextClosed });
    setTogglingForceClosed(true);

    try {
      const result = await toggleForceClosedAction(nextClosed, settings.closed_notice);
      if (!result.ok) {
        setSettings(prevSettings);
        showToast(result.error || 'Could not update kitchen status.', 'error');
        return;
      }

      if (result.data) {
        setSettings(result.data);
      }
      showToast(
        nextClosed
          ? 'Kitchen closed manually. Customers see your closed notice.'
          : 'Kitchen is now accepting orders!',
        nextClosed ? 'warning' : 'success'
      );
    } catch {
      setSettings(prevSettings);
      showToast('Network error while updating kitchen status.', 'error');
    } finally {
      setTogglingForceClosed(false);
    }
  }

  async function handleToggleSundayOverride() {
    if (isMockMode) {
      showToast('Read-only demo mode. Connect Supabase to toggle Sunday Special.', 'warning');
      return;
    }
    if (togglingSunday) return;

    const prevSettings = settings;
    const nextOverride = !settings.force_show_sunday_special;

    setSettings({ ...settings, force_show_sunday_special: nextOverride });
    setTogglingSunday(true);

    try {
      const result = await toggleSundayOverrideAction(nextOverride);
      if (!result.ok) {
        setSettings(prevSettings);
        showToast(result.error || 'Could not update Sunday Special override.', 'error');
        return;
      }

      if (result.data) {
        setSettings(result.data);
      }
      showToast(
        nextOverride
          ? 'Sunday Special unlocked on the storefront!'
          : 'Sunday Special set back to Sundays only.',
        'success'
      );
    } catch {
      setSettings(prevSettings);
      showToast('Network error while updating Sunday Special.', 'error');
    } finally {
      setTogglingSunday(false);
    }
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOutAdminAction();
    } catch {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-dvh overflow-x-clip pb-8">
      {/* Sticky Compact Header */}
      <header className="sticky top-0 z-40 border-b border-[#E5DAC2] bg-[#0A3B2C] text-white shadow-sm">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DE1F7B] text-white">
              <ChefHat className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold tracking-tight text-white">
                Kitchen Admin
              </h1>
              <p className="truncate text-[11px] text-white/75">
                {initialData.adminEmail || (isMockMode ? 'Read-only Demo Preview' : settings.brand_name)}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white/12 px-3 text-xs font-bold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F6D251]"
            >
              <span className="hidden sm:inline">View Menu</span>
              <span className="sm:hidden">Menu</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            {isMockMode ? (
              <Link
                href="/admin/login"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/25 px-3 text-xs font-bold text-white transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F6D251]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sign In</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                aria-label="Sign out of Kitchen Admin"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/25 px-3 text-xs font-bold text-white transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F6D251] disabled:opacity-60"
              >
                {signingOut ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="space-y-4 px-3 pt-4 sm:px-5">
        {/* Dev Mode / Mock Banner */}
        {isMockMode && (
          <div
            data-testid="supabase-missing-banner"
            role="status"
            className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-950"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <div className="space-y-1 text-xs leading-relaxed">
                <p className="font-bold text-amber-950">
                  Read-Only Preview — Supabase Not Configured
                </p>
                <p className="text-amber-900">
                  Showing seed menu data ({items.length} dishes). Mutations and image uploads
                  are disabled until <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.local</code>{' '}
                  contains your Supabase credentials.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Quick Controls Strip */}
        <section
          aria-label="Quick kitchen controls"
          className="grid gap-3 sm:grid-cols-2"
        >
          {/* Master Open / Close Kill-Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={!isClosedOverride}
            onClick={handleToggleForceClosed}
            disabled={togglingForceClosed}
            className={cn(
              'flex min-h-[76px] w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left shadow-sm transition active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C] disabled:opacity-75',
              isClosedOverride
                ? 'border-red-600 bg-red-600 text-white'
                : 'border-emerald-700 bg-emerald-700 text-white'
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20">
                {togglingForceClosed ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <Power className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold leading-tight">
                  {isClosedOverride
                    ? 'Kitchen Closed (Override)'
                    : 'Accepting Orders'}
                </p>
                <p className="mt-0.5 truncate text-[11px] font-medium text-white/90">
                  {isClosedOverride
                    ? settings.closed_notice || 'Tap to re-open ordering immediately'
                    : 'Tap to pause all incoming orders'}
                </p>
              </div>
            </div>
            <span
              aria-hidden="true"
              className="shrink-0 rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider"
            >
              {isClosedOverride ? 'Paused' : 'Live'}
            </span>
          </button>

          {/* Sunday Special Override */}
          <button
            type="button"
            role="switch"
            aria-checked={settings.force_show_sunday_special}
            onClick={handleToggleSundayOverride}
            disabled={togglingSunday}
            className={cn(
              'flex min-h-[76px] w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left shadow-sm transition active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C] disabled:opacity-75',
              settings.force_show_sunday_special
                ? 'border-[#7B2D9E] bg-[#7B2D9E] text-white'
                : 'border-[#E5DAC2] bg-[#FFFDF7] text-[#1E2622] hover:bg-[#F3E9D2]/60'
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                  settings.force_show_sunday_special
                    ? 'bg-white/20 text-white'
                    : 'bg-[#7B2D9E]/12 text-[#7B2D9E]'
                )}
              >
                {togglingSunday ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold leading-tight">
                  Sunday Special Override
                </p>
                <p
                  className={cn(
                    'mt-0.5 truncate text-[11px] font-medium',
                    settings.force_show_sunday_special ? 'text-white/90' : 'text-[#4A554E]'
                  )}
                >
                  {settings.force_show_sunday_special
                    ? 'Biryanis unlocked today (override ON)'
                    : 'Auto-opens Sundays only (9 AM–9 PM IST)'}
                </p>
              </div>
            </div>
            <span
              aria-hidden="true"
              className={cn(
                'relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors',
                settings.force_show_sunday_special ? 'bg-white/35' : 'bg-[#D6CCB4]'
              )}
            >
              <span
                className={cn(
                  'mt-0.5 inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform',
                  settings.force_show_sunday_special ? 'translate-x-5.5' : 'translate-x-0.5'
                )}
              />
            </span>
          </button>
        </section>

        {/* Accessible 3-Tab Switcher */}
        <div
          role="tablist"
          aria-label="Kitchen admin sections"
          className="grid grid-cols-3 gap-1 rounded-2xl border border-[#E5DAC2] bg-[#F3E9D2]/80 p-1 sm:gap-1.5"
        >
          <button
            id="tab-menu"
            type="button"
            role="tab"
            aria-selected={activeTab === 'menu'}
            aria-controls="panel-menu"
            onClick={() => setActiveTab('menu')}
            className={cn(
              'flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1 rounded-xl px-1.5 text-[11px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C] sm:gap-2 sm:px-2 sm:text-sm',
              activeTab === 'menu'
                ? 'bg-[#0A3B2C] text-white shadow-sm'
                : 'text-[#1E2622] hover:bg-white/60'
            )}
          >
            <UtensilsCrossed className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="truncate">Menu</span>
          </button>

          <button
            id="tab-categories"
            type="button"
            role="tab"
            data-testid="admin-tab-categories"
            aria-selected={activeTab === 'categories'}
            aria-controls="panel-categories"
            onClick={() => setActiveTab('categories')}
            className={cn(
              'flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1 rounded-xl px-1.5 text-[11px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C] sm:gap-2 sm:px-2 sm:text-sm',
              activeTab === 'categories'
                ? 'bg-[#0A3B2C] text-white shadow-sm'
                : 'text-[#1E2622] hover:bg-white/60'
            )}
          >
            <FolderKanban className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="truncate">Categories</span>
          </button>

          <button
            id="tab-settings"
            type="button"
            role="tab"
            aria-selected={activeTab === 'settings'}
            aria-controls="panel-settings"
            onClick={() => setActiveTab('settings')}
            className={cn(
              'flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1 rounded-xl px-1.5 text-[11px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C] sm:gap-2 sm:px-2 sm:text-sm',
              activeTab === 'settings'
                ? 'bg-[#0A3B2C] text-white shadow-sm'
                : 'text-[#1E2622] hover:bg-white/60'
            )}
          >
            <Settings className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="truncate">Settings</span>
          </button>
        </div>

        {/* Tab Panels */}
        <div
          id="panel-menu"
          role="tabpanel"
          aria-labelledby="tab-menu"
          hidden={activeTab !== 'menu'}
        >
          <MenuManager
            categories={categories}
            items={items}
            isMockMode={isMockMode}
            onItemsChange={setItems}
            onOpenCategories={() => setActiveTab('categories')}
          />
        </div>

        <div
          id="panel-categories"
          role="tabpanel"
          aria-labelledby="tab-categories"
          hidden={activeTab !== 'categories'}
        >
          <CategoryManager
            categories={categories}
            items={items}
            isMockMode={isMockMode}
            onCategoriesChange={setCategories}
            onCategoryDeleted={handleCategoryDeleted}
          />
        </div>

        <div
          id="panel-settings"
          role="tabpanel"
          aria-labelledby="tab-settings"
          hidden={activeTab !== 'settings'}
        >
          <StoreSettingsPanel
            settings={settings}
            isMockMode={isMockMode}
            onSettingsUpdated={setSettings}
          />
        </div>
      </main>
    </div>
  );
}
