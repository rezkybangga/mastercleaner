'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpenCheck,
  Download,
  Loader2,
  Plus,
  Printer,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { formatDate, formatRupiah, getMonthRange, toLocalDateInput } from '@/lib/utils';

export default function AccountingPage() {
  const initialRange = getMonthRange();
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  // Manual Journal Entry Modal
  const [journalOpen, setJournalOpen] = useState(false);
  const [jDate, setJDate] = useState(toLocalDateInput());
  const [jDesc, setJDesc] = useState('');
  const [jLines, setJLines] = useState([
    { account_id: '', debit: '', credit: '', memo: '' },
    { account_id: '', debit: '', credit: '', memo: '' },
  ]);
  const [jError, setJError] = useState('');
  const [jSaving, setJSaving] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ startDate, endDate });
      const res = await fetch(`/api/accounting/reports?${qs.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        setReport(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadReports();
    const handler = () => loadReports();
    window.addEventListener('mc:data-updated', handler);
    return () => window.removeEventListener('mc:data-updated', handler);
  }, [loadReports]);

  const pl = report?.profitLoss || {};
  const bs = report?.balanceSheet || {};
  const accounts = report?.accounts || [];
  const journals = report?.journals || [];

  const handleExportCsv = () => {
    const rows = [
      ['Laporan Laba Rugi MasterCleaner', `${startDate} s/d ${endDate}`],
      [''],
      ['Keterangan', 'Nominal (Rp)'],
      ['Penjualan Kotor', pl.grossSales || 0],
      ['Diskon Penjualan', -(pl.totalDiscount || 0)],
      ['Penjualan Bersih', pl.netSales || 0],
      ['Pendapatan Lain-lain', pl.otherIncomeTotal || 0],
      ['Total Pendapatan', pl.totalRevenue || 0],
      ['Harga Pokok Penjualan (HPP)', -(pl.totalCogs || 0)],
      ['Laba Kotor', pl.grossProfit || 0],
      ...(pl.expenses || []).map((e) => [`Beban: ${e.category_name}`, -(e.total || 0)]),
      ['Total Beban Operasional', -(pl.totalExpenses || 0)],
      ['LABA / RUGI BERSIH', pl.netProfit || 0],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laba-rugi-mastercleaner-${startDate}-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenJournalModal = () => {
    setJError('');
    setJDate(toLocalDateInput());
    setJDesc('');
    setJLines([
      { account_id: String(accounts[0]?.id || ''), debit: '', credit: '', memo: '' },
      { account_id: String(accounts[4]?.id || accounts[1]?.id || ''), debit: '', credit: '', memo: '' },
    ]);
    setJournalOpen(true);
  };

  const handleSaveJournal = async (e) => {
    e.preventDefault();
    setJError('');
    setJSaving(true);
    try {
      const res = await fetch('/api/accounting/journals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entry_date: jDate,
          description: jDesc,
          lines: jLines.map((l) => ({
            account_id: Number(l.account_id),
            debit: Number(l.debit || 0),
            credit: Number(l.credit || 0),
            memo: l.memo,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan jurnal.');
      setJournalOpen(false);
      loadReports();
    } catch (err) {
      setJError(err.message);
    } finally {
      setJSaving(false);
    }
  };

  const totalJDebit = jLines.reduce((s, l) => s + Number(l.debit || 0), 0);
  const totalJCredit = jLines.reduce((s, l) => s + Number(l.credit || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header & Period Filter */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight">Akuntansi & Laporan Laba Rugi</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Pantau pendapatan penjualan, HPP produk, beban operasional, laba bersih, dan jurnal umum.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border bg-card px-3 py-1.5">
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-8 border-0 p-0 text-xs w-32"
            />
            <span className="text-xs text-muted-foreground">s/d</span>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-8 border-0 p-0 text-xs w-32"
            />
          </div>
          <Button variant="outline" size="sm" onClick={handleExportCsv} className="gap-1.5">
            <Download className="h-4 w-4" />
            CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1.5">
            <Printer className="h-4 w-4" />
            Cetak
          </Button>
        </div>
      </div>

      {loading && !report ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
        </div>
      ) : (
        <>
          {/* Headline Profit & Loss KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Total Pendapatan</p>
                <p className="text-xl sm:text-2xl font-bold tabular-nums mt-1">
                  {formatRupiah(pl.totalRevenue)}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {pl.totalInvoices || 0} nota penjualan
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">HPP & Laba Kotor</p>
                <p className="text-xl sm:text-2xl font-bold tabular-nums text-sky-600 dark:text-sky-400 mt-1">
                  {formatRupiah(pl.grossProfit)}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">
                  HPP: {formatRupiah(pl.totalCogs)} • Margin {pl.grossMarginPercent || 0}%
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Total Beban Operasional</p>
                <p className="text-xl sm:text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400 mt-1">
                  {formatRupiah(pl.totalExpenses)}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {(pl.expenses || []).length} pos biaya
                </p>
              </CardContent>
            </Card>
            <Card
              className={
                (pl.netProfit || 0) >= 0
                  ? 'border-emerald-500/35 bg-emerald-500/5'
                  : 'border-rose-500/35 bg-rose-500/5'
              }
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-muted-foreground">Laba / Rugi Bersih</p>
                  {(pl.netProfit || 0) >= 0 ? (
                    <TrendingUp className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-rose-600" />
                  )}
                </div>
                <p
                  className={`text-xl sm:text-2xl font-extrabold tabular-nums mt-1 ${
                    (pl.netProfit || 0) >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatRupiah(pl.netProfit)}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Margin Bersih: {pl.netMarginPercent || 0}%
                </p>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="profit-loss">
            <TabsList className="no-print flex-wrap h-auto">
              <TabsTrigger value="profit-loss">Laporan Laba Rugi</TabsTrigger>
              <TabsTrigger value="balance-sheet">Posisi Keuangan (Neraca)</TabsTrigger>
              <TabsTrigger value="journals">Jurnal Umum & Akun</TabsTrigger>
            </TabsList>

            {/* Tab 1: Profit & Loss Statement */}
            <TabsContent value="profit-loss">
              <Card className="print-surface">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpenCheck className="h-5 w-5 text-primary" />
                    Laporan Laba Rugi MasterCleaner
                  </CardTitle>
                  <CardDescription>
                    Periode {formatDate(startDate)} s/d {formatDate(endDate)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5 text-sm tabular-nums">
                  {/* Pendapatan */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-primary">
                      1. Pendapatan Usaha
                    </p>
                    <div className="rounded-xl border divide-y">
                      <div className="flex justify-between p-3">
                        <span>Penjualan Kotor Produk MasterCleaner</span>
                        <span className="font-medium">{formatRupiah(pl.grossSales)}</span>
                      </div>
                      <div className="flex justify-between p-3 text-rose-600 dark:text-rose-400">
                        <span>Potongan / Diskon Penjualan</span>
                        <span>({formatRupiah(pl.totalDiscount)})</span>
                      </div>
                      {Number(pl.totalShipping) > 0 && (
                        <div className="flex justify-between p-3">
                          <span>Ongkos Kirim Tertagih</span>
                          <span>{formatRupiah(pl.totalShipping)}</span>
                        </div>
                      )}
                      {(pl.otherIncome || []).map((inc, idx) => (
                        <div key={idx} className="flex justify-between p-3">
                          <span>{inc.label}</span>
                          <span>{formatRupiah(inc.total)}</span>
                        </div>
                      ))}
                      <div className="flex justify-between p-3 bg-muted/40 font-bold">
                        <span>Total Pendapatan Bersih</span>
                        <span>{formatRupiah(pl.totalRevenue)}</span>
                      </div>
                    </div>
                  </div>

                  {/* HPP */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                      2. Harga Pokok Penjualan (HPP)
                    </p>
                    <div className="rounded-xl border divide-y">
                      <div className="flex justify-between p-3 text-rose-600 dark:text-rose-400">
                        <span>Total Modal Produk Terjual (COGS)</span>
                        <span>({formatRupiah(pl.totalCogs)})</span>
                      </div>
                      <div className="flex justify-between p-3 bg-sky-500/10 font-bold">
                        <span>Laba Kotor (Gross Profit)</span>
                        <span>{formatRupiah(pl.grossProfit)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Beban Operasional */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                      3. Beban Operasional
                    </p>
                    <div className="rounded-xl border divide-y">
                      {(pl.expenses || []).length === 0 ? (
                        <div className="p-3 text-muted-foreground">
                          Tidak ada beban operasional tercatat pada periode ini.
                        </div>
                      ) : (
                        pl.expenses.map((exp, idx) => (
                          <div key={idx} className="flex justify-between p-3">
                            <span>
                              {exp.account_code !== '-' ? `[${exp.account_code}] ` : ''}
                              {exp.category_name}
                            </span>
                            <span className="text-rose-600 dark:text-rose-400">
                              ({formatRupiah(exp.total)})
                            </span>
                          </div>
                        ))
                      )}
                      <div className="flex justify-between p-3 bg-muted/40 font-bold">
                        <span>Total Beban Operasional</span>
                        <span className="text-rose-600 dark:text-rose-400">
                          ({formatRupiah(pl.totalExpenses)})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Net Profit */}
                  <div
                    className={`flex items-center justify-between rounded-2xl border p-4 text-base font-extrabold ${
                      (pl.netProfit || 0) >= 0
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    <span>
                      {(pl.netProfit || 0) >= 0 ? 'LABA BERSIH USAHA' : 'RUGI BERSIH USAHA'}
                    </span>
                    <span className="text-lg">{formatRupiah(pl.netProfit)}</span>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab 2: Balance Sheet Summary */}
            <TabsContent value="balance-sheet">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Aset Lancar & Kas Usaha</CardTitle>
                    <CardDescription>Posisi kekayaan usaha saat ini (real-time)</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm tabular-nums">
                    {(bs.wallets || []).map((w) => (
                      <div key={w.id} className="flex justify-between rounded-xl border p-3">
                        <span>Kas/Bank: {w.name}</span>
                        <span className="font-semibold">{formatRupiah(w.current_balance)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between rounded-xl border p-3">
                      <span>Piutang Pelanggan (Nota Belum Lunas)</span>
                      <span className="font-semibold text-amber-600">
                        {formatRupiah(bs.receivables)}
                      </span>
                    </div>
                    <div className="flex justify-between rounded-xl border p-3">
                      <span>Persediaan Barang ({bs.totalUnits || 0} unit)</span>
                      <span className="font-semibold">{formatRupiah(bs.inventoryValue)}</span>
                    </div>
                    <div className="flex justify-between rounded-xl bg-primary/10 border border-primary/25 p-3.5 font-bold text-base">
                      <span>Total Aset Usaha</span>
                      <span className="text-primary">{formatRupiah(bs.totalAssets)}</span>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Bagan Akun (Chart of Accounts)</CardTitle>
                    <CardDescription>{accounts.length} akun akuntansi aktif</CardDescription>
                  </CardHeader>
                  <CardContent className="max-h-[420px] overflow-y-auto space-y-2">
                    {accounts.map((acc) => (
                      <div
                        key={acc.id}
                        className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-mono font-bold text-primary mr-2">{acc.code}</span>
                          <span className="font-medium">{acc.name}</span>
                        </div>
                        <Badge variant="outline" className="uppercase text-[10px]">
                          {acc.type}
                        </Badge>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Tab 3: General Journals */}
            <TabsContent value="journals" className="space-y-4">
              <div className="flex justify-end">
                <Button onClick={handleOpenJournalModal} size="sm" className="gap-1.5">
                  <Plus className="h-4 w-4" />
                  Buat Jurnal Manual
                </Button>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Jurnal Umum Double-Entry</CardTitle>
                  <CardDescription>
                    Otomatis terbuat dari nota penjualan, transaksi keuangan, dan entri manual.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {journals.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      Belum ada entri jurnal pada periode ini.
                    </p>
                  ) : (
                    journals.map((je) => (
                      <div key={je.id} className="rounded-xl border p-3.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold">{je.description}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {formatDate(je.entry_date)} • Ref: {je.reference_type} • Oleh:{' '}
                              {je.user_name || 'Sistem'}
                            </p>
                          </div>
                          <Badge variant="secondary">JRN-{je.id}</Badge>
                        </div>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Akun</TableHead>
                              <TableHead className="text-right">Debit</TableHead>
                              <TableHead className="text-right">Kredit</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {(je.lines || []).map((line) => (
                              <TableRow key={line.id}>
                                <TableCell className="py-1.5 text-xs">
                                  <span className="font-mono text-primary mr-1.5">
                                    {line.account_code}
                                  </span>
                                  {line.account_name}
                                </TableCell>
                                <TableCell className="py-1.5 text-right text-xs tabular-nums">
                                  {Number(line.debit) > 0 ? formatRupiah(line.debit) : '-'}
                                </TableCell>
                                <TableCell className="py-1.5 text-right text-xs tabular-nums">
                                  {Number(line.credit) > 0 ? formatRupiah(line.credit) : '-'}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </>
      )}

      {/* Manual Journal Entry Modal */}
      <Dialog open={journalOpen} onOpenChange={setJournalOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Buat Entri Jurnal Umum Manual</DialogTitle>
            <DialogDescription>
              Pastikan total Debit dan total Kredit seimbang (balance) sebelum menyimpan.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveJournal} className="space-y-4">
            {jError && (
              <Alert variant="destructive">
                <AlertDescription>{jError}</AlertDescription>
              </Alert>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Tanggal Jurnal</Label>
                <Input
                  type="date"
                  value={jDate}
                  onChange={(e) => setJDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label>Keterangan</Label>
                <Input
                  value={jDesc}
                  onChange={(e) => setJDesc(e.target.value)}
                  placeholder="Contoh: Setoran modal awal pemilik"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              {jLines.map((line, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-12 sm:col-span-5">
                    <Select
                      value={line.account_id}
                      onValueChange={(v) =>
                        setJLines((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, account_id: v } : x))
                        )
                      }
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue placeholder="Pilih Akun" />
                      </SelectTrigger>
                      <SelectContent>
                        {accounts.map((a) => (
                          <SelectItem key={a.id} value={String(a.id)}>
                            {a.code} - {a.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-5 sm:col-span-3">
                    <Input
                      type="number"
                      min="0"
                      placeholder="Debit"
                      value={line.debit}
                      onChange={(e) =>
                        setJLines((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, debit: e.target.value } : x))
                        )
                      }
                      className="h-9 text-xs tabular-nums"
                    />
                  </div>
                  <div className="col-span-5 sm:col-span-3">
                    <Input
                      type="number"
                      min="0"
                      placeholder="Kredit"
                      value={line.credit}
                      onChange={(e) =>
                        setJLines((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, credit: e.target.value } : x))
                        )
                      }
                      className="h-9 text-xs tabular-nums"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex justify-end">
                    {jLines.length > 2 && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => setJLines((prev) => prev.filter((_, i) => i !== idx))}
                        className="h-8 w-8 text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setJLines((prev) => [
                    ...prev,
                    { account_id: String(accounts[0]?.id || ''), debit: '', credit: '', memo: '' },
                  ])
                }
              >
                + Tambah Baris
              </Button>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2 text-xs tabular-nums">
              <span>Total Debit: {formatRupiah(totalJDebit)}</span>
              <span>Total Kredit: {formatRupiah(totalJCredit)}</span>
              <Badge
                variant={
                  totalJDebit > 0 && Math.abs(totalJDebit - totalJCredit) < 0.01
                    ? 'success'
                    : 'warning'
                }
              >
                {totalJDebit > 0 && Math.abs(totalJDebit - totalJCredit) < 0.01
                  ? 'Seimbang'
                  : 'Belum Seimbang'}
              </Badge>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setJournalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={jSaving}>
                {jSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan Jurnal
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
