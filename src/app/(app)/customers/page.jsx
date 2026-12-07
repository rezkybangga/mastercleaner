'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Edit3,
  History,
  Loader2,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  Users,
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
import { formatDate, formatRupiah } from '@/lib/utils';

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [customerType, setCustomerType] = useState('retail');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [historyModal, setHistoryModal] = useState(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (typeFilter !== 'all') qs.set('type', typeFilter);

      const res = await fetch(`/api/customers?${qs.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setCustomers(data.customers || []);
      }
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setCustomerType('retail');
    setNotes('');
    setFormOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setName(c.name || '');
    setPhone(c.phone || '');
    setEmail(c.email || '');
    setAddress(c.address || '');
    setCustomerType(c.customer_type || 'retail');
    setNotes(c.notes || '');
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/customers/${editing.id}` : '/api/customers';
      const method = editing ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          email,
          address,
          customer_type: customerType,
          notes,
        }),
      });
      if (res.ok) {
        setFormOpen(false);
        loadCustomers();
      } else {
        const err = await res.json();
        alert(err.error || 'Gagal menyimpan pelanggan.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c) => {
    if (!confirm(`Hapus data pelanggan "${c.name}"?`)) return;
    const res = await fetch(`/api/customers/${c.id}`, { method: 'DELETE' });
    if (res.ok) loadCustomers();
  };

  const openHistory = async (c) => {
    const res = await fetch(`/api/customers/${c.id}`, { cache: 'no-store' });
    if (res.ok) {
      setHistoryModal(await res.json());
    }
  };

  const waUrl = (phoneNumber) => {
    const clean = String(phoneNumber || '').replace(/\D/g, '');
    if (!clean) return null;
    const formatted = clean.startsWith('0') ? `62${clean.slice(1)}` : clean;
    return `https://wa.me/${formatted}`;
  };

  const totalSpentAll = customers.reduce((s, c) => s + Number(c.total_spent || 0), 0);
  const totalUnpaidAll = customers.reduce((s, c) => s + Number(c.total_unpaid || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight">Data Pelanggan MasterCleaner</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Database pelanggan retail, reseller laundry, dan mitra bisnis beserta riwayat belanja.
          </p>
        </div>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="h-4 w-4" />
          Tambah Pelanggan
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Pelanggan Terdaftar</p>
            <p className="text-2xl font-bold tabular-nums mt-1">{customers.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Akumulasi Belanja Pelanggan</p>
            <p className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
              {formatRupiah(totalSpentAll)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Piutang Pelanggan</p>
            <p className="text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
              {formatRupiah(totalUnpaidAll)}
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
              placeholder="Cari nama, nomor HP/WA, atau alamat pelanggan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Segmen</SelectItem>
              <SelectItem value="retail">Retail</SelectItem>
              <SelectItem value="reseller">Reseller</SelectItem>
              <SelectItem value="corporate">Corporate / Mitra</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Customer List */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Direktori Pelanggan</CardTitle>
          <CardDescription>{customers.length} pelanggan</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : customers.length === 0 ? (
            <div className="py-12 text-center">
              <Users className="h-10 w-10 mx-auto text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">Belum ada data pelanggan.</p>
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Pelanggan</TableHead>
                      <TableHead>Segmen</TableHead>
                      <TableHead>Kontak & Alamat</TableHead>
                      <TableHead className="text-right">Order</TableHead>
                      <TableHead className="text-right">Total Belanja</TableHead>
                      <TableHead className="text-right">Piutang</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customers.map((c) => {
                      const wa = waUrl(c.phone);
                      return (
                        <TableRow key={c.id}>
                          <TableCell>
                            <p className="font-semibold">{c.name}</p>
                            {c.notes && (
                              <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                                {c.notes}
                              </p>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="uppercase text-[10px]">
                              {c.customer_type}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs">
                            <p className="font-medium">{c.phone || '-'}</p>
                            <p className="text-muted-foreground truncate max-w-[220px]">
                              {c.address || '-'}
                            </p>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {c.total_orders || 0}x
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatRupiah(c.total_spent)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {Number(c.total_unpaid) > 0 ? (
                              <span className="font-semibold text-amber-600">
                                {formatRupiah(c.total_unpaid)}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              {wa && (
                                <Button asChild size="icon" variant="ghost" className="h-8 w-8">
                                  <a href={wa} target="_blank" rel="noopener noreferrer" title="Chat WhatsApp">
                                    <MessageCircle className="h-4 w-4 text-emerald-600" />
                                  </a>
                                </Button>
                              )}
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => openHistory(c)}
                                className="h-8 w-8"
                                title="Riwayat Pembelian"
                              >
                                <History className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => openEdit(c)}
                                className="h-8 w-8"
                              >
                                <Edit3 className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleDelete(c)}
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
              <div className="md:hidden space-y-3">
                {customers.map((c) => {
                  const wa = waUrl(c.phone);
                  return (
                    <div key={c.id} className="rounded-xl border p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-sm">{c.name}</p>
                          <p className="text-xs text-muted-foreground">{c.phone || 'Tanpa HP'}</p>
                        </div>
                        <Badge variant="outline" className="uppercase text-[10px]">
                          {c.customer_type}
                        </Badge>
                      </div>
                      {c.address && <p className="text-xs text-muted-foreground">{c.address}</p>}
                      <div className="flex justify-between text-xs border-t pt-2 tabular-nums">
                        <span>{c.total_orders || 0} transaksi</span>
                        <span className="font-bold">{formatRupiah(c.total_spent)}</span>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        {wa && (
                          <Button asChild size="sm" variant="outline" className="flex-1 h-8 gap-1">
                            <a href={wa} target="_blank" rel="noopener noreferrer">
                              <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                              WhatsApp
                            </a>
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openHistory(c)}
                          className="flex-1 h-8 gap-1"
                        >
                          <History className="h-3.5 w-3.5" />
                          Riwayat
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => openEdit(c)}
                          className="h-8 w-8"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleDelete(c)}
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

      {/* Create / Edit Customer Modal */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Data Pelanggan' : 'Tambah Pelanggan Baru'}</DialogTitle>
            <DialogDescription>
              Simpan kontak pelanggan agar mudah dipilih saat pembuatan nota penjualan.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1">
              <Label>Nama Pelanggan / Usaha</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Laundry Bersih Jaya"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>No. HP / WhatsApp</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812..."
                />
              </div>
              <div className="space-y-1">
                <Label>Tipe Pelanggan</Label>
                <Select value={customerType} onValueChange={setCustomerType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="retail">Retail</SelectItem>
                    <SelectItem value="reseller">Reseller</SelectItem>
                    <SelectItem value="corporate">Corporate / Mitra</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label>Email (Opsional)</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@pelanggan.id"
              />
            </div>

            <div className="space-y-1">
              <Label>Alamat Pengiriman</Label>
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Alamat lengkap..."
              />
            </div>

            <div className="space-y-1">
              <Label>Catatan</Label>
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Preferensi produk atau jadwal order..."
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan Pelanggan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Customer Purchase History Modal */}
      <Dialog open={Boolean(historyModal)} onOpenChange={(o) => !o && setHistoryModal(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Riwayat Belanja: {historyModal?.customer?.name}</DialogTitle>
            <DialogDescription>
              {historyModal?.customer?.phone} • {historyModal?.customer?.address || 'Tanpa alamat'}
            </DialogDescription>
          </DialogHeader>
          {historyModal?.sales?.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Pelanggan ini belum memiliki nota penjualan.
            </p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {(historyModal?.sales || []).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border p-3 text-sm"
                >
                  <div>
                    <p className="font-mono text-xs font-bold text-primary">{s.invoice_number}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(s.sale_date)} • {s.payment_method}
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-bold">{formatRupiah(s.total_amount)}</p>
                    <Badge
                      variant={s.payment_status === 'paid' ? 'success' : 'warning'}
                      className="text-[10px]"
                    >
                      {s.payment_status === 'paid' ? 'Lunas' : 'Belum Lunas'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
