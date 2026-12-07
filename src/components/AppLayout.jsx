'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  BookOpenCheck,
  Cpu,
  HardDrive,
  LayoutDashboard,
  Loader2,
  Menu,
  Package,
  Plus,
  ReceiptText,
  Undo2,
} from 'lucide-react';
import { AppSidebar, MAIN_NAV, ADMIN_NAV, SUPERADMIN_NAV, SidebarNavContent } from '@/components/AppSidebar';
import { ThemeToggle } from '@/components/ThemeToggle';
import { TransactionFormModal } from '@/components/TransactionFormModal';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const ALL_PAGES = [...MAIN_NAV, ...ADMIN_NAV, ...SUPERADMIN_NAV];

export function AppLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();

  const [loading, setLoading] = useState(true);
  const [authUser, setAuthUser] = useState(null);
  const [effectiveUser, setEffectiveUser] = useState(null);
  const [isImpersonating, setIsImpersonating] = useState(false);
  const [storeSettings, setStoreSettings] = useState({ store_name: 'MasterCleaner' });

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [sysMetrics, setSysMetrics] = useState(null);

  // Global quick transaction modal (+ button on mobile bottom bar)
  const [quickTxOpen, setQuickTxOpen] = useState(false);
  const [wallets, setWallets] = useState([]);
  const [accounts, setAccounts] = useState([]);

  const fetchAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (!res.ok) {
        router.replace('/');
        return;
      }
      const data = await res.json();
      setAuthUser(data.authUser);
      setEffectiveUser(data.effectiveUser);
      setIsImpersonating(Boolean(data.isImpersonating));
      if (data.storeSettings) setStoreSettings(data.storeSettings);
      setLoading(false);
    } catch {
      router.replace('/');
    }
  }, [router]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('mc_sidebar_collapsed');
      if (saved === 'true') setSidebarCollapsed(true);
    } catch {
      // ignore
    }
    fetchAuth();
  }, [fetchAuth]);

  const isAdmin = authUser?.role === 'admin' || authUser?.role === 'superadmin';

  // Live CPU & Storage indicators for admin and superadmin
  useEffect(() => {
    if (!isAdmin) return;
    let mounted = true;
    const loadMetrics = async () => {
      try {
        const res = await fetch('/api/system/metrics', { cache: 'no-store' });
        if (res.ok && mounted) {
          setSysMetrics(await res.json());
        }
      } catch {
        // ignore
      }
    };
    loadMetrics();
    const timer = setInterval(loadMetrics, 15000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [isAdmin]);

  const toggleCollapse = () => {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    try {
      localStorage.setItem('mc_sidebar_collapsed', String(next));
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/');
  };

  const handleStopImpersonating = async () => {
    await fetch('/api/superadmin/impersonate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: null }),
    });
    await fetchAuth();
    window.location.reload();
  };

  const handleOpenQuickTx = async () => {
    try {
      const res = await fetch('/api/transactions?type=all');
      if (res.ok) {
        const data = await res.json();
        setWallets(data.wallets || []);
        setAccounts(data.accounts || []);
      }
    } catch {
      // ignore
    }
    setQuickTxOpen(true);
  };

  const activePage = ALL_PAGES.find(
    (p) => pathname === p.href || pathname.startsWith(`${p.href}/`)
  );
  const pageTitle = activePage?.label || 'MasterCleaner';

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Memuat workspace MasterCleaner...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Desktop Permanent Collapsible Sidebar */}
      <AppSidebar
        user={authUser}
        storeName={storeSettings?.store_name || 'MasterCleaner'}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleCollapse}
        onLogout={handleLogout}
      />

      {/* Mobile & Tablet Slide Drawer */}
      <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
        <SheetContent side="left" className="p-0 w-72">
          <SheetHeader className="sr-only">
            <SheetTitle>Menu Navigasi MasterCleaner</SheetTitle>
          </SheetHeader>
          <SidebarNavContent
            user={authUser}
            storeName={storeSettings?.store_name || 'MasterCleaner'}
            isMobile
            onNavigate={() => setMobileSheetOpen(false)}
            onLogout={handleLogout}
          />
        </SheetContent>
      </Sheet>

      {/* Main Content Wrapper */}
      <div
        className={cn(
          'flex min-h-screen flex-col transition-all duration-300',
          sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-64'
        )}
      >
        {/* Sticky Smart Header */}
        <header className="no-print sticky top-0 z-20 border-b bg-background/85 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="lg:hidden shrink-0"
                onClick={() => setMobileSheetOpen(true)}
                aria-label="Buka menu navigasi"
              >
                <Menu className="h-5 w-5" />
              </Button>
              <div className="min-w-0">
                <h1 className="truncate text-base sm:text-lg font-bold tracking-tight">
                  {pageTitle}
                </h1>
                <p className="hidden sm:block truncate text-xs text-muted-foreground">
                  {storeSettings?.store_name || 'MasterCleaner'} • Manajemen Usaha Pembersih
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Live CPU & Storage Indicators (Admin & Superadmin) */}
              {isAdmin && sysMetrics && (
                <div className="hidden md:flex items-center gap-2 rounded-xl border bg-card/80 px-3 py-1.5 text-xs tabular-nums shadow-xs">
                  <span
                    className="flex items-center gap-1.5 text-muted-foreground"
                    title={`Memory: ${sysMetrics.memPercent}%`}
                  >
                    <Cpu className="h-3.5 w-3.5 text-emerald-500" />
                    <span>CPU</span>
                    <strong className="text-foreground">{sysMetrics.cpuPercent}%</strong>
                  </span>
                  <span className="h-3.5 w-px bg-border" />
                  <span
                    className="flex items-center gap-1.5 text-muted-foreground"
                    title={`${sysMetrics.tableCount} tabel SQL`}
                  >
                    <HardDrive className="h-3.5 w-3.5 text-sky-500" />
                    <span>SQL</span>
                    <strong className="text-foreground">{sysMetrics.dbSizeMb} MB</strong>
                  </span>
                </div>
              )}

              {/* Quick Desktop Transaction Button */}
              <Button
                type="button"
                size="sm"
                onClick={handleOpenQuickTx}
                className="hidden sm:inline-flex gap-1.5 shadow-sm"
              >
                <Plus className="h-4 w-4" />
                Catat Keuangan
              </Button>

              <ThemeToggle />

              <div className="hidden sm:flex items-center gap-2 rounded-xl border bg-card px-2.5 py-1.5">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary/15 text-xs font-bold text-primary uppercase">
                  {(authUser?.full_name || 'A')[0]}
                </div>
                <div className="text-left leading-tight">
                  <p className="text-xs font-semibold max-w-[110px] truncate">
                    {authUser?.full_name}
                  </p>
                  <p className="text-[10px] text-muted-foreground uppercase">{authUser?.role}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Admin CPU & Storage compact bar */}
          {isAdmin && sysMetrics && (
            <div className="flex md:hidden items-center justify-between gap-2 border-t bg-muted/40 px-4 py-1 text-[11px] text-muted-foreground tabular-nums">
              <span className="flex items-center gap-1">
                <Activity className="h-3 w-3 text-emerald-500" />
                Server Live
              </span>
              <div className="flex items-center gap-3">
                <span>
                  CPU <strong className="text-foreground">{sysMetrics.cpuPercent}%</strong>
                </span>
                <span>
                  RAM <strong className="text-foreground">{sysMetrics.memPercent}%</strong>
                </span>
                <span>
                  DB <strong className="text-foreground">{sysMetrics.dbSizeMb} MB</strong>
                </span>
              </div>
            </div>
          )}

          {/* Yellow Superadmin Impersonation Banner */}
          {isImpersonating && effectiveUser && (
            <div className="border-t border-amber-500/40 bg-amber-400/20 px-4 py-2.5 text-amber-950 dark:bg-amber-500/15 dark:text-amber-100">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>
                    Mode Superadmin: Sedang memantau akun{' '}
                    <strong>
                      {effectiveUser.full_name} (@{effectiveUser.username})
                    </strong>
                    .
                  </span>
                  <Badge variant="warning" className="hidden sm:inline-flex">
                    Monitoring
                  </Badge>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleStopImpersonating}
                  className="h-7 gap-1.5 border-amber-600/40 bg-white/80 text-amber-950 hover:bg-white dark:bg-amber-950/60 dark:text-amber-100"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Kembali ke Data Pribadi
                </Button>
              </div>
            </div>
          )}
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile & Tablet Bottom Quick Navigation Bar (< lg) */}
      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 border-t bg-card/95 backdrop-blur-md pb-safe">
        <div className="grid grid-cols-5 items-center h-16 px-1">
          <Link
            href="/dashboard"
            className={cn(
              'flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors',
              pathname === '/dashboard' ? 'text-primary' : 'text-muted-foreground'
            )}
          >
            <LayoutDashboard className="h-5 w-5" />
            <span>Beranda</span>
          </Link>

          <Link
            href="/sales"
            className={cn(
              'flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors',
              pathname === '/sales' ? 'text-primary' : 'text-muted-foreground'
            )}
          >
            <ReceiptText className="h-5 w-5" />
            <span>Nota</span>
          </Link>

          {/* Floating Center + Quick Action Button */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={handleOpenQuickTx}
              aria-label="Catat Transaksi Cepat"
              className="-mt-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-lg shadow-emerald-600/30 ring-4 ring-background transition-transform active:scale-95"
            >
              <Plus className="h-7 w-7" />
            </button>
          </div>

          <Link
            href="/products"
            className={cn(
              'flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors',
              pathname === '/products' ? 'text-primary' : 'text-muted-foreground'
            )}
          >
            <Package className="h-5 w-5" />
            <span>Stok</span>
          </Link>

          <Link
            href="/accounting"
            className={cn(
              'flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors',
              pathname === '/accounting' ? 'text-primary' : 'text-muted-foreground'
            )}
          >
            <BookOpenCheck className="h-5 w-5" />
            <span>Laba Rugi</span>
          </Link>
        </div>
      </nav>

      {/* Global Quick Transaction Modal */}
      <TransactionFormModal
        open={quickTxOpen}
        onOpenChange={setQuickTxOpen}
        wallets={wallets}
        accounts={accounts}
        onSaved={() => {
          window.dispatchEvent(new CustomEvent('mc:data-updated'));
        }}
      />
    </div>
  );
}
