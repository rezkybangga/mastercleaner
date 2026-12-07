'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDownUp,
  Camera,
  Edit3,
  ExternalLink,
  ImagePlus,
  Loader2,
  Package,
  PackagePlus,
  Plus,
  QrCode,
  Search,
  Trash2,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { QrCodeModal } from '@/components/QrCodeModal';
import { compressImageFile } from '@/lib/image-utils';
import { formatDateTime, formatRupiah } from '@/lib/utils';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState({});
  const [movements, setMovements] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Product Form Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Pembersih Lantai');
  const [unit, setUnit] = useState('Botol');
  const [costPrice, setCostPrice] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [stock, setStock] = useState('0');
  const [minStock, setMinStock] = useState('5');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  const galleryInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  // Stock Mutation Modal
  const [stockTarget, setStockTarget] = useState(null);
  const [mutType, setMutType] = useState('in');
  const [mutQty, setMutQty] = useState('1');
  const [mutNotes, setMutNotes] = useState('');
  const [recordExpense, setRecordExpense] = useState(false);
  const [mutWalletId, setMutWalletId] = useState('1');
  const [mutTotalCost, setMutTotalCost] = useState('');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (categoryFilter !== 'all') qs.set('category', categoryFilter);
      if (statusFilter !== 'all') qs.set('status', statusFilter);

      const res = await fetch(`/api/products?${qs.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
        setCategories(data.categories || []);
        setSummary(data.summary || {});
        setMovements(data.movements || []);
        setWallets(data.wallets || []);
      }
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, statusFilter]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const openCreateModal = () => {
    setEditing(null);
    setSku(`MC-${Math.floor(1000 + Math.random() * 9000)}`);
    setName('');
    setCategory('Pembersih Lantai');
    setUnit('Botol');
    setCostPrice('');
    setSellPrice('');
    setStock('0');
    setMinStock('5');
    setDescription('');
    setImageUrl('');
    setIsPublic(true);
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (p) => {
    setEditing(p);
    setSku(p.sku);
    setName(p.name);
    setCategory(p.category);
    setUnit(p.unit);
    setCostPrice(String(p.cost_price));
    setSellPrice(String(p.sell_price));
    setStock(String(p.stock));
    setMinStock(String(p.min_stock));
    setDescription(p.description || '');
    setImageUrl(p.image_url || '');
    setIsPublic(p.is_public === undefined ? true : Boolean(p.is_public));
    setFormError('');
    setFormOpen(true);
  };

  const handleProductImagePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1000, 0.78);
      setImageUrl(compressed);
      setFormError('');
    } catch (err) {
      setFormError(err.message);
    }
    e.target.value = '';
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const url = editing ? `/api/products/${editing.id}` : '/api/products';
      const method = editing ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sku,
          name,
          category,
          unit,
          cost_price: Number(costPrice || 0),
          sell_price: Number(sellPrice || 0),
          stock: parseInt(stock || 0, 10),
          min_stock: parseInt(minStock || 5, 10),
          description,
          image_url: imageUrl || null,
          is_public: isPublic,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan produk.');
      setFormOpen(false);
      loadProducts();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p) => {
    if (!confirm(`Nonaktifkan produk "${p.name}"?`)) return;
    const res = await fetch(`/api/products/${p.id}`, { method: 'DELETE' });
    if (res.ok) loadProducts();
  };

  const openStockModal = (p) => {
    setStockTarget(p);
    setMutType('in');
    setMutQty('10');
    setMutNotes('');
    setRecordExpense(false);
    setMutWalletId(String(wallets[0]?.id || '1'));
    setMutTotalCost(String(Number(p.cost_price || 0) * 10));
  };

  const handleStockSubmit = async (e) => {
    e.preventDefault();
    if (!stockTarget) return;
    const res = await fetch(`/api/products/${stockTarget.id}/stock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: mutType,
        quantity: parseInt(mutQty || 0, 10),
        notes: mutNotes,
        record_expense: recordExpense,
        wallet_id: Number(mutWalletId),
        total_cost: Number(mutTotalCost || 0),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || 'Gagal memperbarui stok.');
      return;
    }
    setStockTarget(null);
    loadProducts();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight">Produk & Stok MasterCleaner</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Kelola katalog pembersih, harga modal (HPP), harga jual, stok tersedia, dan kartu stok.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setQrOpen(true)} className="gap-1.5">
            <QrCode className="h-4 w-4 text-primary" />
            QR Katalog
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <a href="/katalog" target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4" />
              Katalog Publik
            </a>
          </Button>
          <Button onClick={openCreateModal} className="gap-2">
            <Plus className="h-4 w-4" />
            Tambah Produk
          </Button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Produk Aktif</p>
            <p className="text-2xl font-bold tabular-nums mt-1">{summary.totalProducts || 0}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Total {summary.totalUnits || 0} unit tersedia
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Nilai Modal Stok</p>
            <p className="text-xl sm:text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
              {formatRupiah(summary.inventoryValue)}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">Valuasi berdasarkan HPP</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Potensi Omzet Stok</p>
            <p className="text-xl sm:text-2xl font-bold tabular-nums mt-1">
              {formatRupiah(summary.potentialRevenue)}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">Jika seluruh stok terjual</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Perlu Restok</p>
            <p className="text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
              {(summary.lowStock || 0) + (summary.outOfStock || 0)}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {summary.lowStock || 0} menipis • {summary.outOfStock || 0} habis
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="catalog">
        <TabsList>
          <TabsTrigger value="catalog">Katalog & Stok Produk</TabsTrigger>
          <TabsTrigger value="movements">Riwayat Mutasi Stok</TabsTrigger>
        </TabsList>

        <TabsContent value="catalog" className="space-y-4">
          <Card>
            <CardContent className="p-4 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Cari nama produk, SKU, atau kategori..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Kategori" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Kategori</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="Status Stok" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Stok</SelectItem>
                  <SelectItem value="low">Stok Menipis</SelectItem>
                  <SelectItem value="out">Stok Habis</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0 sm:p-6">
              {loading ? (
                <div className="flex h-40 items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : products.length === 0 ? (
                <div className="py-12 text-center">
                  <Package className="h-10 w-10 mx-auto text-muted-foreground/50 mb-2" />
                  <p className="text-sm text-muted-foreground">Belum ada produk ditemukan.</p>
                </div>
              ) : (
                <>
                  <div className="hidden md:block">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>SKU</TableHead>
                          <TableHead>Produk</TableHead>
                          <TableHead className="text-right">HPP (Modal)</TableHead>
                          <TableHead className="text-right">Harga Jual</TableHead>
                          <TableHead className="text-right">Stok</TableHead>
                          <TableHead className="text-right">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {products.map((p) => {
                          const isOut = p.stock <= 0;
                          const isLow = p.stock > 0 && p.stock <= p.min_stock;
                          return (
                            <TableRow key={p.id}>
                              <TableCell className="font-mono text-xs">{p.sku}</TableCell>
                              <TableCell>
                                <div className="flex items-center gap-3">
                                  {p.image_url ? (
                                    <img
                                      src={p.image_url}
                                      alt={p.name}
                                      className="h-11 w-11 shrink-0 rounded-lg border object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                                      <Package className="h-5 w-5" />
                                    </div>
                                  )}
                                  <div>
                                    <p className="font-semibold">{p.name}</p>
                                    <p className="text-xs text-muted-foreground">
                                      {p.category} • Satuan: {p.unit}
                                      {p.is_public === 0 && ' • Tersembunyi dari Katalog'}
                                    </p>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="text-right tabular-nums text-muted-foreground">
                                {formatRupiah(p.cost_price)}
                              </TableCell>
                              <TableCell className="text-right tabular-nums font-semibold">
                                {formatRupiah(p.sell_price)}
                              </TableCell>
                              <TableCell className="text-right tabular-nums">
                                <Badge
                                  variant={
                                    isOut ? 'destructive' : isLow ? 'warning' : 'success'
                                  }
                                >
                                  {p.stock} {p.unit}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => openStockModal(p)}
                                    className="h-8 gap-1"
                                  >
                                    <PackagePlus className="h-3.5 w-3.5 text-primary" />
                                    Stok
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    onClick={() => openEditModal(p)}
                                    className="h-8 w-8"
                                  >
                                    <Edit3 className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    onClick={() => handleDelete(p)}
                                    className="h-8 w-8 text-destructive"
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

                  {/* Mobile Cards */}
                  <div className="md:hidden p-4 space-y-3">
                    {products.map((p) => {
                      const isOut = p.stock <= 0;
                      const isLow = p.stock > 0 && p.stock <= p.min_stock;
                      return (
                        <div key={p.id} className="rounded-xl border p-3.5 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {p.image_url ? (
                                <img
                                  src={p.image_url}
                                  alt={p.name}
                                  className="h-11 w-11 shrink-0 rounded-lg border object-cover"
                                />
                              ) : (
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                                  <Package className="h-5 w-5" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <span className="font-mono text-[11px] text-muted-foreground">
                                  {p.sku} • {p.category}
                                </span>
                                <p className="font-semibold text-sm truncate">{p.name}</p>
                              </div>
                            </div>
                            <Badge variant={isOut ? 'destructive' : isLow ? 'warning' : 'success'}>
                              {p.stock} {p.unit}
                            </Badge>
                          </div>
                          <div className="flex justify-between text-xs border-t pt-2 tabular-nums">
                            <span className="text-muted-foreground">
                              Modal: {formatRupiah(p.cost_price)}
                            </span>
                            <span className="font-bold text-primary">
                              Jual: {formatRupiah(p.sell_price)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openStockModal(p)}
                              className="flex-1 h-8 gap-1"
                            >
                              <ArrowDownUp className="h-3.5 w-3.5" />
                              Update Stok
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => openEditModal(p)}
                              className="h-8 w-8"
                            >
                              <Edit3 className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleDelete(p)}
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
        </TabsContent>

        <TabsContent value="movements">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Log Mutasi Stok Terbaru</CardTitle>
              <CardDescription>
                Riwayat barang masuk, keluar dari penjualan kasir, dan stock opname.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Waktu</TableHead>
                    <TableHead>Produk</TableHead>
                    <TableHead>Tipe</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Sebelum → Sesudah</TableHead>
                    <TableHead>Catatan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movements.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatDateTime(m.created_at)}
                      </TableCell>
                      <TableCell>
                        <p className="font-medium text-sm">{m.product_name}</p>
                        <p className="text-[11px] font-mono text-muted-foreground">{m.sku}</p>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            m.type === 'in' ? 'success' : m.type === 'out' ? 'destructive' : 'info'
                          }
                        >
                          {m.type === 'in' ? 'Masuk' : m.type === 'out' ? 'Keluar' : 'Opname'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-bold tabular-nums">
                        {m.quantity} {m.unit}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-xs">
                        {m.previous_stock} → <strong>{m.new_stock}</strong>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {m.notes || '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create / Edit Product Modal */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Produk MasterCleaner' : 'Tambah Produk Baru'}</DialogTitle>
            <DialogDescription>
              Lengkapi detail produk pembersih, harga modal (HPP), harga jual, dan batas stok minimal.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveProduct} className="space-y-3">
            {formError && (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Kode SKU</Label>
                <Input value={sku} onChange={(e) => setSku(e.target.value)} required />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label>Nama Produk</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Pembersih Lantai Sereh 1L"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Kategori</Label>
                <Input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  list="mc-prod-cat"
                />
                <datalist id="mc-prod-cat">
                  <option value="Pembersih Lantai" />
                  <option value="Dapur & Piring" />
                  <option value="Kamar Mandi" />
                  <option value="Kaca & Permukaan" />
                  <option value="Disinfektan" />
                  <option value="Laundry" />
                </datalist>
              </div>
              <div className="space-y-1">
                <Label>Satuan</Label>
                <Input
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="Botol / Jerigen / Pcs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Harga Modal / HPP (Rp)</Label>
                <Input
                  type="number"
                  min="0"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  className="tabular-nums"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Harga Jual (Rp)</Label>
                <Input
                  type="number"
                  min="1"
                  value={sellPrice}
                  onChange={(e) => setSellPrice(e.target.value)}
                  className="tabular-nums"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {!editing && (
                <div className="space-y-1">
                  <Label>Stok Awal</Label>
                  <Input
                    type="number"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="tabular-nums"
                  />
                </div>
              )}
              <div className="space-y-1">
                <Label>Batas Peringatan Stok Menipis</Label>
                <Input
                  type="number"
                  min="0"
                  value={minStock}
                  onChange={(e) => setMinStock(e.target.value)}
                  className="tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Deskripsi (Opsional)</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Keterangan singkat produk..."
              />
            </div>

            {/* Upload Foto Produk untuk Katalog */}
            <div className="rounded-xl border border-dashed p-3 bg-muted/30 space-y-2">
              <Label className="text-xs font-semibold">Foto Produk Katalog (Opsional)</Label>
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleProductImagePick}
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleProductImagePick}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex-1 gap-1.5"
                >
                  <ImagePlus className="h-4 w-4 text-primary" />
                  Pilih Gambar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex-1 gap-1.5"
                >
                  <Camera className="h-4 w-4 text-primary" />
                  Kamera
                </Button>
              </div>
              {imageUrl && (
                <div className="relative inline-block mt-1">
                  <img
                    src={imageUrl}
                    alt="Preview produk"
                    className="h-28 w-28 rounded-xl border object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="absolute -right-2 -top-2 rounded-full bg-destructive p-1 text-white shadow"
                    title="Hapus foto produk"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="accent-primary"
                />
                Tampilkan di Katalog Publik (saat stok tersedia)
              </label>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan Produk
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Stock Mutation Modal */}
      <Dialog open={Boolean(stockTarget)} onOpenChange={(o) => !o && setStockTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Kelola Stok: {stockTarget?.name}</DialogTitle>
            <DialogDescription>
              Stok saat ini: <strong>{stockTarget?.stock} {stockTarget?.unit}</strong>
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleStockSubmit} className="space-y-3">
            <div className="space-y-1">
              <Label>Jenis Penyesuaian</Label>
              <Select value={mutType} onValueChange={setMutType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="in">Stok Masuk / Restok (+)</SelectItem>
                  <SelectItem value="out">Stok Keluar / Rusak (-)</SelectItem>
                  <SelectItem value="adjustment">Stock Opname (Set Angka Pasti)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>
                {mutType === 'adjustment' ? 'Stok Fisik Sebenarnya' : 'Jumlah Unit'}
              </Label>
              <Input
                type="number"
                min={mutType === 'adjustment' ? '0' : '1'}
                value={mutQty}
                onChange={(e) => {
                  setMutQty(e.target.value);
                  if (stockTarget) {
                    setMutTotalCost(
                      String(Number(stockTarget.cost_price || 0) * Number(e.target.value || 0))
                    );
                  }
                }}
                className="tabular-nums font-bold"
                required
              />
            </div>

            {mutType === 'in' && (
              <div className="rounded-xl border bg-muted/40 p-3 space-y-2.5">
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={recordExpense}
                    onChange={(e) => setRecordExpense(e.target.checked)}
                    className="rounded border-input accent-primary"
                  />
                  Catat pembelian restok ini sebagai pengeluaran kas?
                </label>

                {recordExpense && (
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Bayar Dari Dompet</Label>
                      <Select value={mutWalletId} onValueChange={setMutWalletId}>
                        <SelectTrigger className="h-9 text-xs bg-background">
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
                    <div className="space-y-1">
                      <Label className="text-xs">Total Biaya Beli (Rp)</Label>
                      <Input
                        type="number"
                        min="0"
                        value={mutTotalCost}
                        onChange={(e) => setMutTotalCost(e.target.value)}
                        className="h-9 text-xs tabular-nums bg-background"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1">
              <Label>Catatan</Label>
              <Input
                value={mutNotes}
                onChange={(e) => setMutNotes(e.target.value)}
                placeholder="Contoh: Restok dari supplier / botol bocor"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setStockTarget(null)}>
                Batal
              </Button>
              <Button type="submit">Simpan Mutasi Stok</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <QrCodeModal
        open={qrOpen}
        onOpenChange={setQrOpen}
        path="/katalog"
        title="QR Katalog Produk Ready MasterCleaner"
        subtitle="Pelanggan dapat scan barcode ini untuk melihat katalog produk & stok ready."
      />
    </div>
  );
}
