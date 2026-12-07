'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Edit3,
  Eye,
  Loader2,
  Plus,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TransactionFormModal } from '@/components/TransactionFormModal';
import { formatDate, formatRupiah } from '@/lib/utils';

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [summary, setSummary] = useState({ totalIncome: 0, totalExpense: 0, netCashflow: 0 });
  const [loading, setLoading] = useState(true);

  const [typeFilter, setTypeFilter] = useState('all');
  const [walletFilter, setWalletFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [previewImg, setPreviewImg] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (typeFilter !== 'all') qs.set('type', typeFilter);
      if (walletFilter !== 'all') qs.set('walletId', walletFilter);
      if (search) qs.set('search', search);

      const res = await fetch(`/api/transactions?${qs.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions || []);
        setWallets(data.wallets || []);
        setAccounts(data.accounts || []);
        setSummary(data.summary || { totalIncome: 0, totalExpense: 0, netCashflow: 0 });
      }
    } finally {
      setLoading(false);
    }
  }, [typeFilter, walletFilter, search]);

  useEffect(() => {
    loadData();
    const handler = () => loadData();
    window.addEventListener('mc:data-updated', handler);
    return () => window.removeEventListener('mc:data-updated', handler);
  }, [loadData]);

  const handleDelete = async (tx) => {
    if (!confirm(`Hapus transaksi "${tx.description || tx.category}"?`)) return;
    const res = await fetch(`/api/transactions/${tx.id}`, { method: 'DELETE' });
    if (res.ok) {
      loadData();
    } else {
      const data = await res.json();
      alert(data.error || 'Gagal menghapus transaksi.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight">Keluar Masuk Keuangan</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Kelola kas tunai, rekening bank, transfer saldo, dan simpan foto struk pengeluaran.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingTx(null);
            setModalOpen(true);
          }}
          className="gap-2"
        >
          <Plus className="h-4 w-4" />
          Catat Transaksi
        </Button>
      </div>

      {/* Wallets Horizontal Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {wallets.map((w) => (
          <Card key={w.id} className="border-primary/15">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase">{w.type}</p>
                <p className="text-sm font-semibold mt-0.5">{w.name}</p>
                <p className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
                  {formatRupiah(w.current_balance)}
                </p>
              </div>
              <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
                <Wallet className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Period Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-emerald-500/5 border-emerald-500/20">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Pemasukan (Filter)</p>
            <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
              +{formatRupiah(summary.totalIncome)}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-rose-500/5 border-rose-500/20">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Pengeluaran (Filter)</p>
            <p className="text-xl font-bold text-rose-600 dark:text-rose-400 tabular-nums mt-1">
              -{formatRupiah(summary.totalExpense)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Arus Kas Bersih</p>
            <p className="text-xl font-bold tabular-nums mt-1">
              {formatRupiah(summary.netCashflow)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cari kategori atau keterangan transaksi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Jenis</SelectItem>
              <SelectItem value="income">Pemasukan</SelectItem>
              <SelectItem value="expense">Pengeluaran</SelectItem>
              <SelectItem value="transfer">Transfer</SelectItem>
            </SelectContent>
          </Select>
          <Select value={walletFilter} onValueChange={setWalletFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Dompet</SelectItem>
              {wallets.map((w) => (
                <SelectItem key={w.id} value={String(w.id)}>
                  {w.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Transactions List */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Riwayat Mutasi Keuangan</CardTitle>
          <CardDescription>{transactions.length} transaksi tercatat</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : transactions.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Belum ada transaksi keuangan yang sesuai filter.
            </p>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Jenis</TableHead>
                      <TableHead>Kategori & Keterangan</TableHead>
                      <TableHead>Dompet</TableHead>
                      <TableHead>Struk</TableHead>
                      <TableHead className="text-right">Nominal</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDate(tx.transaction_date)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              tx.type === 'income'
                                ? 'success'
                                : tx.type === 'expense'
                                ? 'destructive'
                                : 'info'
                            }
                          >
                            {tx.type === 'income'
                              ? 'Masuk'
                              : tx.type === 'expense'
                              ? 'Keluar'
                              : 'Transfer'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <p className="font-medium">{tx.category}</p>
                          <p className="text-xs text-muted-foreground">{tx.description}</p>
                        </TableCell>
                        <TableCell className="text-xs">
                          {tx.wallet_name}
                          {tx.to_wallet_name ? ` → ${tx.to_wallet_name}` : ''}
                        </TableCell>
                        <TableCell>
                          {tx.receipt_image ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setPreviewImg(tx.receipt_image)}
                              className="h-7 gap-1 text-xs"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Lihat
                            </Button>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell
                          className={`text-right font-bold tabular-nums ${
                            tx.type === 'income'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : tx.type === 'expense'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-sky-600 dark:text-sky-400'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                          {formatRupiah(tx.amount)}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          {tx.reference_type !== 'sale' ? (
                            <div className="inline-flex items-center gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => {
                                  setEditingTx(tx);
                                  setModalOpen(true);
                                }}
                                className="h-8 w-8"
                              >
                                <Edit3 className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleDelete(tx)}
                                className="h-8 w-8 text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">Auto Nota</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden space-y-3">
                {transactions.map((tx) => (
                  <div key={tx.id} className="rounded-xl border p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            tx.type === 'income'
                              ? 'bg-emerald-500/15 text-emerald-600'
                              : tx.type === 'expense'
                              ? 'bg-rose-500/15 text-rose-600'
                              : 'bg-sky-500/15 text-sky-600'
                          }`}
                        >
                          {tx.type === 'income' ? (
                            <ArrowDownLeft className="h-4 w-4" />
                          ) : tx.type === 'expense' ? (
                            <ArrowUpRight className="h-4 w-4" />
                          ) : (
                            <ArrowLeftRight className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{tx.category}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {tx.description}
                          </p>
                        </div>
                      </div>
                      <p
                        className={`text-sm font-bold tabular-nums shrink-0 ${
                          tx.type === 'income'
                            ? 'text-emerald-600'
                            : tx.type === 'expense'
                            ? 'text-rose-600'
                            : 'text-sky-600'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                        {formatRupiah(tx.amount)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground border-t pt-2">
                      <span>
                        {tx.wallet_name}
                        {tx.to_wallet_name ? ` → ${tx.to_wallet_name}` : ''} •{' '}
                        {formatDate(tx.transaction_date)}
                      </span>
                      <div className="flex items-center gap-1">
                        {tx.receipt_image && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setPreviewImg(tx.receipt_image)}
                            className="h-7 px-2 text-xs"
                          >
                            Struk
                          </Button>
                        )}
                        {tx.reference_type !== 'sale' && (
                          <>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => {
                                setEditingTx(tx);
                                setModalOpen(true);
                              }}
                              className="h-7 w-7"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleDelete(tx)}
                              className="h-7 w-7 text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <TransactionFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        initialData={editingTx}
        wallets={wallets}
        accounts={accounts}
        onSaved={loadData}
      />

      {/* Receipt Lightbox */}
      <Dialog open={Boolean(previewImg)} onOpenChange={(o) => !o && setPreviewImg('')}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Foto Struk / Bukti Transaksi</DialogTitle>
          </DialogHeader>
          {previewImg && (
            <img
              src={previewImg}
              alt="Bukti transaksi"
              className="w-full max-h-[70vh] rounded-xl object-contain bg-muted"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
