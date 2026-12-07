'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Plus,
  Printer,
  ReceiptText,
  Search,
  ShoppingCart,
  Trash2,
  Wallet,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { PrintReceiptModal } from '@/components/PrintReceiptModal';
import { formatDateTime, formatRupiah, toLocalDateInput } from '@/lib/utils';

export default function SalesPage() {
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [storeSettings, setStoreSettings] = useState({});
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // POS / Create Invoice Dialog
  const [posOpen, setPosOpen] = useState(false);
  const [customerId, setCustomerId] = useState('walkin');
  const [walkinName, setWalkinName] = useState('Pelanggan Umum');
  const [saleDate, setSaleDate] = useState(toLocalDateInput());
  const [walletId, setWalletId] = useState('1');
  const [paymentMethod, setPaymentMethod] = useState('Tunai');
  const [discount, setDiscount] = useState('0');
  const [shippingCost, setShippingCost] = useState('0');
  const [paidAmount, setPaidAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [cart, setCart] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [posError, setPosError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Print Modal
  const [printOpen, setPrintOpen] = useState(false);
  const [printData, setPrintData] = useState({ sale: null, items: [] });

  // Pay Receivable Modal
  const [payTarget, setPayTarget] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payWalletId, setPayWalletId] = useState('1');
  const [payMethod, setPayMethod] = useState('Transfer BCA');

  const fetchSales = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (statusFilter !== 'all') qs.set('status', statusFilter);

      const res = await fetch(`/api/sales?${qs.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setSales(data.sales || []);
        setProducts(data.products || []);
        setCustomers(data.customers || []);
        setWallets(data.wallets || []);
        setStoreSettings(data.storeSettings || {});
        if (data.wallets?.[0] && !walletId) {
          setWalletId(String(data.wallets[0].id));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, walletId]);

  useEffect(() => {
    fetchSales();
  }, [fetchSales]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.unit_price) * Number(item.quantity), 0),
    [cart]
  );

  const taxRate = Number(storeSettings?.tax_rate || 0);
  const discountNum = Math.max(0, Number(discount || 0));
  const shippingNum = Math.max(0, Number(shippingCost || 0));
  const taxAmount = Math.round((Math.max(0, subtotal - discountNum) * taxRate) / 100);
  const grandTotal = Math.max(0, subtotal - discountNum + shippingNum + taxAmount);

  const handleOpenPos = () => {
    setPosError('');
    setCart([]);
    setCustomerId('walkin');
    setWalkinName('Pelanggan Umum');
    setSaleDate(toLocalDateInput());
    setWalletId(String(wallets[0]?.id || '1'));
    setPaymentMethod('Tunai');
    setDiscount('0');
    setShippingCost('0');
    setPaidAmount('');
    setNotes('');
    setSelectedProductId(products[0] ? String(products[0].id) : '');
    setPosOpen(true);
  };

  const addProductToCart = (pid) => {
    const prod = products.find((p) => String(p.id) === String(pid));
    if (!prod) return;
    if (prod.stock <= 0) {
      setPosError(`Stok "${prod.name}" sedang habis.`);
      return;
    }
    setPosError('');
    setCart((prev) => {
      const existing = prev.find((c) => c.product_id === prod.id);
      if (existing) {
        if (existing.quantity + 1 > prod.stock) {
          setPosError(`Maksimal stok tersedia untuk "${prod.name}" adalah ${prod.stock}.`);
          return prev;
        }
        return prev.map((c) =>
          c.product_id === prod.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [
        ...prev,
        {
          product_id: prod.id,
          name: prod.name,
          unit: prod.unit,
          max_stock: prod.stock,
          unit_price: Number(prod.sell_price),
          quantity: 1,
        },
      ];
    });
  };

  const updateCartItem = (productId, field, value) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.product_id !== productId) return item;
        if (field === 'quantity') {
          const qty = Math.max(1, Math.min(item.max_stock, parseInt(value || 1, 10)));
          return { ...item, quantity: qty };
        }
        return { ...item, [field]: Math.max(0, Number(value || 0)) };
      })
    );
  };

  const removeCartItem = (productId) => {
    setCart((prev) => prev.filter((item) => item.product_id !== productId));
  };

  const openPrintInvoice = async (saleId) => {
    const res = await fetch(`/api/sales/${saleId}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      setPrintData({ sale: data.sale, items: data.items || [] });
      setPrintOpen(true);
    }
  };

  const handleSubmitSale = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      setPosError('Tambahkan minimal 1 produk ke keranjang nota.');
      return;
    }

    setSubmitting(true);
    setPosError('');
    try {
      const resolvedPaid = paidAmount === '' ? grandTotal : Number(paidAmount);
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_id: customerId === 'walkin' ? null : Number(customerId),
          customer_name: customerId === 'walkin' ? walkinName : undefined,
          sale_date: saleDate,
          discount: discountNum,
          shipping_cost: shippingNum,
          tax_rate: taxRate,
          paid_amount: resolvedPaid,
          payment_method: paymentMethod,
          wallet_id: Number(walletId),
          notes,
          items: cart.map((c) => ({
            product_id: c.product_id,
            quantity: c.quantity,
            unit_price: c.unit_price,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat nota.');

      setPosOpen(false);
      await fetchSales();
      await openPrintInvoice(data.id);
    } catch (err) {
      setPosError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSale = async (sale) => {
    if (!confirm(`Batalkan & hapus nota ${sale.invoice_number}? Stok produk akan dikembalikan.`)) {
      return;
    }
    const res = await fetch(`/api/sales/${sale.id}`, { method: 'DELETE' });
    if (res.ok) {
      fetchSales();
    } else {
      const err = await res.json();
      alert(err.error || 'Gagal membatalkan nota.');
    }
  };

  const handlePayReceivable = async (e) => {
    e.preventDefault();
    if (!payTarget) return;
    const res = await fetch(`/api/sales/${payTarget.id}/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: Number(payAmount),
        wallet_id: Number(payWalletId),
        payment_method: payMethod,
      }),
    });
    if (res.ok) {
      setPayTarget(null);
      fetchSales();
    } else {
      const err = await res.json();
      alert(err.error || 'Gagal mencatat pelunasan.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight">Penjualan & Cetak Nota</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Buat transaksi kasir, potong stok otomatis, catat piutang, dan cetak nota thermal/A4.
          </p>
        </div>
        <Button onClick={handleOpenPos} className="gap-2 shadow-sm">
          <Plus className="h-4 w-4" />
          Buat Nota Baru
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cari nomor nota atau nama pelanggan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Status Pembayaran" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              <SelectItem value="paid">Lunas</SelectItem>
              <SelectItem value="partial">DP / Sebagian</SelectItem>
              <SelectItem value="unpaid">Belum Lunas (Piutang)</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Invoices List */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Daftar Nota Penjualan</CardTitle>
          <CardDescription>{sales.length} nota ditemukan</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : sales.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <ReceiptText className="h-10 w-10 mx-auto text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">Belum ada nota penjualan.</p>
              <Button size="sm" variant="outline" onClick={handleOpenPos}>
                Buat Nota Pertama
              </Button>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>No. Nota</TableHead>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Pelanggan</TableHead>
                      <TableHead>Pembayaran</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Dibayar</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sales.map((s) => {
                      const remain = Math.max(0, Number(s.total_amount) - Number(s.paid_amount));
                      return (
                        <TableRow key={s.id}>
                          <TableCell className="font-mono font-semibold text-primary">
                            {s.invoice_number}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                            {formatDateTime(s.sale_date)}
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">{s.customer_name}</div>
                            <div className="text-xs text-muted-foreground">
                              {s.item_count} item • Kasir: {s.cashier_name || 'Admin'}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">
                            <div>{s.payment_method}</div>
                            <div className="text-muted-foreground">{s.wallet_name}</div>
                          </TableCell>
                          <TableCell className="text-right font-bold tabular-nums">
                            {formatRupiah(s.total_amount)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            <div>{formatRupiah(s.paid_amount)}</div>
                            {remain > 0 && (
                              <div className="text-[11px] text-amber-600 dark:text-amber-400">
                                Sisa {formatRupiah(remain)}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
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
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              {remain > 0 && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setPayTarget(s);
                                    setPayAmount(String(remain));
                                    setPayWalletId(String(wallets[0]?.id || '1'));
                                  }}
                                  className="h-8 gap-1 text-emerald-600"
                                >
                                  <Wallet className="h-3.5 w-3.5" />
                                  Lunasi
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openPrintInvoice(s.id)}
                                className="h-8 gap-1"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                Cetak
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleDeleteSale(s)}
                                className="h-8 w-8 text-destructive hover:bg-destructive/10"
                                title="Batalkan Nota"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile / Tablet Cards */}
              <div className="md:hidden space-y-3">
                {sales.map((s) => {
                  const remain = Math.max(0, Number(s.total_amount) - Number(s.paid_amount));
                  return (
                    <div key={s.id} className="rounded-xl border p-3.5 space-y-2.5 bg-card">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-bold text-primary">
                            {s.invoice_number}
                          </span>
                          <p className="font-semibold text-sm">{s.customer_name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {formatDateTime(s.sale_date)} • {s.payment_method}
                          </p>
                        </div>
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

                      <div className="flex items-center justify-between border-t pt-2 text-xs tabular-nums">
                        <span className="text-muted-foreground">{s.item_count} item</span>
                        <div className="text-right">
                          <span className="text-sm font-bold">{formatRupiah(s.total_amount)}</span>
                          {remain > 0 && (
                            <p className="text-[11px] text-amber-600">Sisa: {formatRupiah(remain)}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openPrintInvoice(s.id)}
                          className="flex-1 h-8 gap-1.5"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Cetak Nota
                        </Button>
                        {remain > 0 && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setPayTarget(s);
                              setPayAmount(String(remain));
                              setPayWalletId(String(wallets[0]?.id || '1'));
                            }}
                            className="flex-1 h-8 gap-1.5"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Lunasi
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleDeleteSale(s)}
                          className="h-8 w-8 text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* POS / Buat Nota Modal */}
      <Dialog open={posOpen} onOpenChange={setPosOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-primary" />
              Kasir Penjualan MasterCleaner
            </DialogTitle>
            <DialogDescription>
              Pilih produk pembersih yang dibeli pelanggan. Stok dan jurnal akuntansi otomatis diperbarui.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitSale} className="space-y-4">
            {posError && (
              <Alert variant="destructive">
                <AlertDescription>{posError}</AlertDescription>
              </Alert>
            )}

            {/* Customer & Date */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Pelanggan</Label>
                <Select value={customerId} onValueChange={setCustomerId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="walkin">Pelanggan Umum (Walk-in)</SelectItem>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name} ({c.customer_type})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {customerId === 'walkin' && (
                <div className="space-y-1.5">
                  <Label>Nama di Nota</Label>
                  <Input
                    value={walkinName}
                    onChange={(e) => setWalkinName(e.target.value)}
                    placeholder="Nama pembeli..."
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <Label>Tanggal Nota</Label>
                <Input
                  type="date"
                  value={saleDate}
                  onChange={(e) => setSaleDate(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Product Picker */}
            <div className="rounded-xl border bg-muted/30 p-3 space-y-2.5">
              <Label className="text-xs font-semibold">Tambah Produk Pembersih</Label>
              <div className="flex flex-col sm:flex-row gap-2">
                <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                  <SelectTrigger className="flex-1 bg-background">
                    <SelectValue placeholder="Pilih produk MasterCleaner..." />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)} disabled={p.stock <= 0}>
                        {p.name} — {formatRupiah(p.sell_price)} (Stok: {p.stock} {p.unit})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  onClick={() => addProductToCart(selectedProductId)}
                  disabled={!selectedProductId}
                  className="gap-1.5 shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  Tambah ke Nota
                </Button>
              </div>

              {/* Cart Items */}
              {cart.length > 0 && (
                <div className="space-y-2 pt-2">
                  {cart.map((item) => (
                    <div
                      key={item.product_id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border bg-card p-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{item.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          Tersedia: {item.max_stock} {item.unit}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                        <div className="w-28">
                          <Input
                            type="number"
                            min="0"
                            value={item.unit_price}
                            onChange={(e) =>
                              updateCartItem(item.product_id, 'unit_price', e.target.value)
                            }
                            className="h-8 text-xs tabular-nums"
                            title="Harga Jual"
                          />
                        </div>
                        <span className="text-xs text-muted-foreground">x</span>
                        <div className="w-20">
                          <Input
                            type="number"
                            min="1"
                            max={item.max_stock}
                            value={item.quantity}
                            onChange={(e) =>
                              updateCartItem(item.product_id, 'quantity', e.target.value)
                            }
                            className="h-8 text-xs tabular-nums"
                          />
                        </div>
                        <div className="w-28 text-right text-xs font-bold tabular-nums">
                          {formatRupiah(item.unit_price * item.quantity)}
                        </div>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => removeCartItem(item.product_id)}
                          className="h-8 w-8 text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payment & Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Diskon (Rp)</Label>
                    <Input
                      type="number"
                      min="0"
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                      className="tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Ongkos Kirim (Rp)</Label>
                    <Input
                      type="number"
                      min="0"
                      value={shippingCost}
                      onChange={(e) => setShippingCost(e.target.value)}
                      className="tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Metode Bayar</Label>
                    <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Tunai">Tunai</SelectItem>
                        <SelectItem value="Transfer Bank">Transfer Bank</SelectItem>
                        <SelectItem value="QRIS">QRIS</SelectItem>
                        <SelectItem value="Tempo / Piutang">Tempo / Piutang</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Masuk ke Dompet</Label>
                    <Select value={walletId} onValueChange={setWalletId}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {wallets.map((w) => (
                          <SelectItem key={w.id} value={String(w.id)}>
                            {w.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Catatan Nota (Opsional)</Label>
                  <Input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Contoh: Kirim sore hari..."
                  />
                </div>
              </div>

              <div className="rounded-xl border bg-muted/40 p-4 space-y-2.5 flex flex-col justify-between">
                <div className="space-y-1.5 text-sm tabular-nums">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>{formatRupiah(subtotal)}</span>
                  </div>
                  {discountNum > 0 && (
                    <div className="flex justify-between text-rose-600">
                      <span>Diskon</span>
                      <span>-{formatRupiah(discountNum)}</span>
                    </div>
                  )}
                  {shippingNum > 0 && (
                    <div className="flex justify-between">
                      <span>Ongkir</span>
                      <span>{formatRupiah(shippingNum)}</span>
                    </div>
                  )}
                  {taxAmount > 0 && (
                    <div className="flex justify-between">
                      <span>Pajak ({taxRate}%)</span>
                      <span>{formatRupiah(taxAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t pt-2 text-base font-bold">
                    <span>Total Tagihan</span>
                    <span className="text-primary">{formatRupiah(grandTotal)}</span>
                  </div>
                </div>

                <div className="space-y-1 pt-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">Nominal Dibayar (Rp)</Label>
                    <button
                      type="button"
                      onClick={() => setPaidAmount(String(grandTotal))}
                      className="text-[11px] font-semibold text-primary hover:underline"
                    >
                      Bayar Pas
                    </button>
                  </div>
                  <Input
                    type="number"
                    min="0"
                    placeholder={`Default lunas (${grandTotal})`}
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    className="tabular-nums font-bold bg-background"
                  />
                  {paidAmount !== '' && Number(paidAmount) > grandTotal && (
                    <p className="text-xs text-emerald-600 font-medium tabular-nums">
                      Kembalian: {formatRupiah(Number(paidAmount) - grandTotal)}
                    </p>
                  )}
                  {paidAmount !== '' && Number(paidAmount) < grandTotal && (
                    <p className="text-xs text-amber-600 font-medium tabular-nums">
                      Sisa Piutang: {formatRupiah(grandTotal - Number(paidAmount))}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPosOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={submitting || cart.length === 0} className="gap-1.5">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan & Cetak Nota
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Pay Receivable Modal */}
      <Dialog open={Boolean(payTarget)} onOpenChange={(o) => !o && setPayTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pelunasan Piutang Nota</DialogTitle>
            <DialogDescription>
              {payTarget?.invoice_number} — {payTarget?.customer_name}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePayReceivable} className="space-y-3">
            <div className="space-y-1.5">
              <Label>Nominal Pembayaran (Rp)</Label>
              <Input
                type="number"
                min="1"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="tabular-nums font-semibold"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Masuk ke Dompet</Label>
              <Select value={payWalletId} onValueChange={setPayWalletId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {wallets.map((w) => (
                    <SelectItem key={w.id} value={String(w.id)}>
                      {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Metode Pembayaran</Label>
              <Input value={payMethod} onChange={(e) => setPayMethod(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPayTarget(null)}>
                Batal
              </Button>
              <Button type="submit">Catat Pelunasan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Print Receipt Modal */}
      <PrintReceiptModal
        open={printOpen}
        onOpenChange={setPrintOpen}
        sale={printData.sale}
        items={printData.items}
        storeSettings={storeSettings}
      />
    </div>
  );
}
