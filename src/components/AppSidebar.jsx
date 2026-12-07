'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  Images,
  LayoutDashboard,
  LogOut,
  Package,
  ReceiptText,
  Settings,
  ShieldAlert,
  Sparkles,
  Users,
  UserCog,
  Wallet,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';

export const MAIN_NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/sales', label: 'Penjualan & Nota', icon: ReceiptText },
  { href: '/transactions', label: 'Keuangan', icon: Wallet },
  { href: '/products', label: 'Produk & Stok', icon: Package },
  { href: '/portfolio', label: 'Portofolio & QR', icon: Images },
  { href: '/customers', label: 'Pelanggan', icon: Users },
  { href: '/accounting', label: 'Akuntansi & Laba Rugi', icon: BookOpenCheck },
];

export const ADMIN_NAV = [
  { href: '/admin/users', label: 'Manajemen User', icon: UserCog },
  { href: '/admin/settings', label: 'Pengaturan', icon: Settings },
];

export const SUPERADMIN_NAV = [
  { href: '/superadmin', label: 'Panel Superadmin', icon: ShieldAlert },
];

export function SidebarNavContent({
  user,
  storeName = 'MasterCleaner',
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  onLogout,
  isMobile = false,
}) {
  const pathname = usePathname();
  const role = user?.role || 'staff';
  const isAdmin = role === 'admin' || role === 'superadmin';
  const isSuperadmin = role === 'superadmin';

  const renderItem = (item) => {
    const Icon = item.icon;
    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => onNavigate?.()}
        title={collapsed && !isMobile ? item.label : undefined}
        className={cn(
          'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
          active
            ? 'bg-primary text-primary-foreground shadow-sm'
            : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
          collapsed && !isMobile && 'justify-center px-2'
        )}
      >
        <Icon className={cn('h-[18px] w-[18px] shrink-0', active && 'text-primary-foreground')} />
        {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
      </Link>
    );
  };

  return (
    <div className="flex h-full flex-col">
      {/* Brand Header */}
      <div
        className={cn(
          'flex items-center justify-between gap-2 px-3 py-4',
          collapsed && !isMobile && 'justify-center px-2'
        )}
      >
        <Link
          href="/dashboard"
          onClick={() => onNavigate?.()}
          className="flex items-center gap-2.5 min-w-0"
        >
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-md">
            <Sparkles className="h-5 w-5" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-foreground">
                {storeName}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">Keuangan & Kasir</p>
            </div>
          )}
        </Link>

        {!isMobile && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className={cn(
              'hidden lg:flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border bg-background text-muted-foreground hover:bg-accent hover:text-foreground',
              collapsed && 'absolute -right-3.5 top-5 shadow-sm'
            )}
            title={collapsed ? 'Perluas Sidebar' : 'Ciutkan Sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      <Separator />

      {/* Scrollable Menu Groups */}
      <div className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
        <div className="space-y-1">
          {(!collapsed || isMobile) && (
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Menu Utama
            </p>
          )}
          {MAIN_NAV.map(renderItem)}
        </div>

        {isAdmin && (
          <div className="space-y-1">
            {(!collapsed || isMobile) && (
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Menu Admin
              </p>
            )}
            {ADMIN_NAV.map(renderItem)}
          </div>
        )}

        {isSuperadmin && (
          <div className="space-y-1">
            {(!collapsed || isMobile) && (
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Superadmin
              </p>
            )}
            {SUPERADMIN_NAV.map(renderItem)}
          </div>
        )}
      </div>

      <Separator />

      {/* Sidebar Footer */}
      <div className="p-3 space-y-2.5">
        {(!collapsed || isMobile) && user && (
          <div className="rounded-xl bg-muted/60 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-semibold text-foreground">{user.full_name}</p>
              <Badge variant="outline" className="text-[10px] uppercase px-1.5 py-0">
                {user.role}
              </Badge>
            </div>
            <p className="truncate text-[11px] text-muted-foreground">@{user.username}</p>
          </div>
        )}

        <div
          className={cn(
            'flex items-center gap-2',
            collapsed && !isMobile ? 'flex-col' : 'justify-between'
          )}
        >
          <ThemeToggle showLabel={!collapsed || isMobile} className={!collapsed || isMobile ? 'flex-1' : ''} />
          <button
            type="button"
            onClick={onLogout}
            title="Keluar"
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive hover:text-white',
              collapsed && !isMobile && 'w-9 h-9 p-0'
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {(!collapsed || isMobile) && <span>Keluar</span>}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AppSidebar({
  user,
  storeName,
  collapsed,
  onToggleCollapse,
  onLogout,
}) {
  return (
    <aside
      className={cn(
        'no-print hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 z-30 border-r bg-card/95 backdrop-blur-md transition-all duration-300',
        collapsed ? 'lg:w-[76px]' : 'lg:w-64'
      )}
    >
      <SidebarNavContent
        user={user}
        storeName={storeName}
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        onLogout={onLogout}
      />
    </aside>
  );
}
