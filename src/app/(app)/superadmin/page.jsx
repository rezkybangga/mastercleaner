'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Database, Eye, Loader2, RefreshCw, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { formatRupiah } from '@/lib/utils';

export default function SuperadminPage() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/superadmin/overview', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Akses khusus Superadmin.');
      setData(json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleImpersonate = async (userId) => {
    const res = await fetch('/api/superadmin/impersonate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId }),
    });
    if (res.ok) {
      router.push('/dashboard');
      setTimeout(() => window.location.reload(), 100);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  const stats = data?.stats || {};
  const users = data?.users || [];
  const tables = data?.tables || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-500" />
            Panel Superadmin MasterCleaner
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Pantau seluruh aktivitas akun staf/kasir, statistik database TiDB/MySQL, dan audit sistem.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadOverview} className="gap-1.5">
          <RefreshCw className="h-4 w-4" />
          Muat Ulang
        </Button>
      </div>

      {/* Global DB Record Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'User', val: stats.total_users },
          { label: 'Produk', val: stats.total_products },
          { label: 'Pelanggan', val: stats.total_customers },
          { label: 'Nota Jual', val: stats.total_sales },
          { label: 'Mutasi Kas', val: stats.total_transactions },
          { label: 'Jurnal', val: stats.total_journals },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="p-3.5">
              <p className="text-[11px] text-muted-foreground">{item.label}</p>
              <p className="text-xl font-bold tabular-nums mt-0.5">{item.val || 0}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* User Monitoring & Impersonation */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Monitoring Akun Pengguna</CardTitle>
          <CardDescription>
            Klik <strong>Pantau Akun</strong> untuk melihat dashboard & transaksi milik user tertentu
            (banner kuning akan tampil di bagian atas).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pengguna</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Mutasi Kas</TableHead>
                <TableHead className="text-right">Nota Jual</TableHead>
                <TableHead className="text-right">Omzet Penjualan</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <p className="font-semibold">{u.full_name}</p>
                    <p className="text-xs font-mono text-muted-foreground">
                      @{u.username} • {u.email}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="uppercase text-[10px]">
                      {u.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{u.tx_count}</TableCell>
                  <TableCell className="text-right tabular-nums">{u.sales_count}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {formatRupiah(u.sales_volume)}
                  </TableCell>
                  <TableCell className="text-right">
                    {u.role !== 'superadmin' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleImpersonate(u.id)}
                        className="h-8 gap-1.5 border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Pantau Akun
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">Akun Utama</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* SQL Tables Status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Database className="h-4 w-4 text-primary" />
            Status Tabel Database SQL
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Tabel</TableHead>
                <TableHead className="text-right">Perkiraan Baris</TableHead>
                <TableHead className="text-right">Ukuran (KB)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tables.map((t) => (
                <TableRow key={t.table_name}>
                  <TableCell className="font-mono text-xs font-medium">{t.table_name}</TableCell>
                  <TableCell className="text-right tabular-nums text-xs">{t.row_count}</TableCell>
                  <TableCell className="text-right tabular-nums text-xs">{t.size_kb} KB</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
