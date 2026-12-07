'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  Loader2,
  Plus,
  ReceiptText,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CashflowChart } from '@/components/CashflowChart';
import { formatDate, formatRupiah } from '@/lib/utils';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [range, setRange] = useState('14d');
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/dashboard?range=${range}`, { cache: 'no-store' });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadDashboard();
    const handler = () => loadDashboard();
    window.addEventListener('mc:data-updated', handler);
    return () => window.removeEventListener('mc:data-updated', handler);
  }, [loadDashboard]);

  if (loading && !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const wallets = data?.wallets || [];
  const lowStockProducts = data?.lowStockProducts || [];
  const recentTransactions = data?.recentTransactions || [];
  const recentSales = data?.recentSales || [];

  return (
    <div className="space-y-6">
      {/* Quick Action Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border bg-gradient-to-r from-emerald-600/10 via-teal-500/5 to-transparent p-4 sm:p-5">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight">
            Ringkasan Operasional MasterCleaner
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Pantau saldo kas, arus kas keluar-masuk, stok pembersih, dan penjualan hari ini.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/sales">
              <Plus className="h-4 w-4" />
              Buat Nota Penjualan
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="gap-1.5">
            <Link href="/accounting">
              <TrendingUp className="h-4 w-4 text-primary" />
              Cek Laba Rugi
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Cards Grid (Responsive: 1 col mobile, 2 cols tablet, 4 cols desktop) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="border-emerald-500/20">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Total Saldo Kas & Bank</span>
              <div className="rounded-xl bg-emerald-500/15 p-2 text-emerald-600 dark:text-emerald-400">
                <Wallet className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums">{formatRupiah(kpis.totalBalance)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {wallets.length} dompet/rekening aktif
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Penjualan Hari Ini</span>
              <div className="rounded-xl bg-sky-500/15 p-2 text-sky-600 dark:text-sky-400">
                <ReceiptText className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums">
              {formatRupiah(kpis.todaySalesTotal)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {kpis.todaySalesCount || 0} nota hari ini • Piutang: {formatRupiah(kpis.totalReceivables)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Arus Kas Bulan Ini</span>
              <div className="rounded-xl bg-primary/15 p-2 text-primary">
                <TrendingUp className="h-4 w-4" />
              </div>
            </div>
            <p
              className={`mt-2 text-2xl font-bold tabular-nums ${
                (kpis.monthNetCashflow || 0) >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatRupiah(kpis.monthNetCashflow)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              Masuk {formatRupiah(kpis.monthIncome)} • Keluar {formatRupiah(kpis.monthExpense)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Stok & Pelanggan</span>
              <div className="rounded-xl bg-amber-500/15 p-2 text-amber-600 dark:text-amber-400">
                <Boxes className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums">
              {kpis.totalUnits || 0} <span className="text-sm font-medium text-muted-foreground">unit</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              Nilai aset stok {formatRupiah(kpis.inventoryValue)} • {kpis.totalCustomers || 0} pelanggan
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Chart + Wallets & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
            <div>
              <CardTitle>Grafik Arus Kas (Pemasukan vs Pengeluaran)</CardTitle>
              <CardDescription>
                Arahkan kursor atau ketuk batang grafik untuk detail harian.
              </CardDescription>
            </div>
            <div className="flex items-center rounded-lg bg-muted p-1 text-xs">
              <button
                type="button"
                onClick={() => setRange('14d')}
                className={`rounded-md px-2.5 py-1 font-medium transition-all ${
                  range === '14d' ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground'
                }`}
              >
                14 Hari
              </button>
              <button
                type="button"
                onClick={() => setRange('30d')}
                className={`rounded-md px-2.5 py-1 font-medium transition-all ${
                  range === '30d' ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground'
                }`}
              >
                30 Hari
              </button>
            </div>
          </CardHeader>
          <CardContent>
            <CashflowChart data={data?.cashflowSeries || []} />
          </CardContent>
        </Card>

        <div className="space-y-6">
          {/* Wallets Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Saldo Dompet & Rekening</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {wallets.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between rounded-xl border bg-muted/30 px-3 py-2.5"
                >
                  <div>
                    <p className="text-sm font-medium">{w.name}</p>
                    <p className="text-[11px] uppercase text-muted-foreground">{w.type}</p>
                  </div>
                  <p className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatRupiah(w.current_balance)}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Low Stock Alerts */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Peringatan Stok Menipis
              </CardTitle>
              <Link href="/products" className="text-xs font-semibold text-primary hover:underline">
                Kelola
              </Link>
            </CardHeader>
            <CardContent>
              {lowStockProducts.length === 0 ? (
                <p className="text-xs text-muted-foreground py-2">
                  Semua stok produk pembersih dalam kondisi aman.
                </p>
              ) : (
                <div className="space-y-2">
                  {lowStockProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl border border-amber-500/25 bg-amber-500/5 px-3 py-2"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate text-xs font-semibold">{p.name}</p>
                        <p className="text-[11px] text-muted-foreground">Min: {p.min_stock} {p.unit}</p>
                      </div>
                      <Badge variant={p.stock <= 0 ? 'destructive' : 'warning'} className="tabular-nums shrink-0">
                        Sisa {p.stock}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Sales & Recent Cashflow */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="text-base">Nota Penjualan Terbaru</CardTitle>
              <CardDescription>Transaksi kasir terbaru</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/sales">Lihat Semua</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentSales.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                Belum ada nota penjualan.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentSales.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 rounded-xl border p-3 hover:bg-muted/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-primary">
                          {s.invoice_number}
                        </span>
                        <Badge
                          variant={
                            s.payment_status === 'paid'
                              ? 'success'
                              : s.payment_status === 'partial'
                              ? 'warning'
                              : 'destructive'
                          }
                        >
                          {s.payment_status === 'paid'
                            ? 'Lunas'
                            : s.payment_status === 'partial'
                            ? 'DP'
                            : 'Piutang'}
                        </Badge>
                      </div>
                      <p className="truncate text-sm font-medium mt-0.5">{s.customer_name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDate(s.sale_date)} • {s.payment_method}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold tabular-nums">{formatRupiah(s.total_amount)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="text-base">Mutasi Keuangan Terbaru</CardTitle>
              <CardDescription>Pemasukan & pengeluaran kas terbaru</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/transactions">Lihat Semua</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentTransactions.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                Belum ada catatan transaksi keuangan.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentTransactions.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-xl border p-3 hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          t.type === 'income'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : t.type === 'expense'
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                            : 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                        }`}
                      >
                        {t.type === 'income' ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{t.description || t.category}</p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {t.wallet_name} • {formatDate(t.transaction_date)}
                        </p>
                      </div>
                    </div>
                    <p
                      className={`text-sm font-bold tabular-nums shrink-0 ${
                        t.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : t.type === 'expense'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-sky-600 dark:text-sky-400'
                      }`}
                    >
                      {t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}
                      {formatRupiah(t.amount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
