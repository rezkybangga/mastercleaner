'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Database, Loader2, Plus, Save, Settings, Trash2, Wallet } from 'lucide-react';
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
import { Alert, AlertDescription } from '@/components/ui/alert';
import { formatRupiah } from '@/lib/utils';

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const [storeName, setStoreName] = useState('MasterCleaner');
  const [tagline, setTagline] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [receiptFooter, setReceiptFooter] = useState('');
  const [taxRate, setTaxRate] = useState('0');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [savingSettings, setSavingSettings] = useState(false);

  const [wallets, setWallets] = useState([]);
  const [newWalletName, setNewWalletName] = useState('');
  const [newWalletType, setNewWalletType] = useState('bank');
  const [newWalletAcc, setNewWalletAcc] = useState('');
  const [newWalletBal, setNewWalletBal] = useState('0');

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/settings', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Akses ditolak');

      const s = data.settings || {};
      setStoreName(s.store_name || 'MasterCleaner');
      setTagline(s.tagline || '');
      setPhone(s.phone || '');
      setEmail(s.email || '');
      setAddress(s.address || '');
      setReceiptFooter(s.receipt_footer || '');
      setTaxRate(String(s.tax_rate ?? 0));
      setLowStockThreshold(String(s.low_stock_threshold ?? 5));
      setWallets(data.wallets || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setSavedMsg('');
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store_name: storeName,
          tagline,
          phone,
          email,
          address,
          receipt_footer: receiptFooter,
          tax_rate: Number(taxRate || 0),
          low_stock_threshold: parseInt(lowStockThreshold || 5, 10),
        }),
      });
      if (res.ok) {
        setSavedMsg('Pengaturan toko & nota berhasil disimpan!');
      } else {
        const d = await res.json();
        alert(d.error || 'Gagal menyimpan pengaturan.');
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddWallet = async (e) => {
    e.preventDefault();
    if (!newWalletName.trim()) return;
    const res = await fetch('/api/wallets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newWalletName,
        type: newWalletType,
        account_number: newWalletAcc,
        initial_balance: Number(newWalletBal || 0),
      }),
    });
    if (res.ok) {
      setNewWalletName('');
      setNewWalletAcc('');
      setNewWalletBal('0');
      loadSettings();
    }
  };

  const handleDeleteWallet = async (w) => {
    if (!confirm(`Hapus/nonaktifkan dompet "${w.name}"?`)) return;
    const res = await fetch(`/api/wallets/${w.id}`, { method: 'DELETE' });
    if (res.ok) loadSettings();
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
            <Settings className="h-5 w-5 text-primary" />
            Pengaturan Toko & Dompet Kas
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Atur identitas usaha di cetak nota, pajak PPN opsional, dan rekening kas/bank MasterCleaner.
          </p>
        </div>
        <Badge variant="success" className="gap-1.5 py-1 px-3">
          <Database className="h-3.5 w-3.5" />
          SQL Terhubung (TiDB / MySQL)
        </Badge>
      </div>

      {savedMsg && (
        <Alert variant="success">
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription>{savedMsg}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Store & Receipt Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Identitas Usaha & Template Nota</CardTitle>
            <CardDescription>Tampil di header dan footer struk penjualan</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveSettings} className="space-y-3.5">
              <div className="space-y-1">
                <Label>Nama Brand / Usaha</Label>
                <Input value={storeName} onChange={(e) => setStoreName(e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label>Tagline / Slogan</Label>
                <Input value={tagline} onChange={(e) => setTagline(e.target.value)} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>No. Telp / WhatsApp Toko</Label>
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Email Usaha</Label>
                  <Input value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Alamat Toko / Gudang</Label>
                <Input value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Catatan Footer Nota</Label>
                <Input value={receiptFooter} onChange={(e) => setReceiptFooter(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Pajak Penjualan (%)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.1"
                    value={taxRate}
                    onChange={(e) => setTaxRate(e.target.value)}
                    className="tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Default Min. Stok</Label>
                  <Input
                    type="number"
                    min="1"
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                    className="tabular-nums"
                  />
                </div>
              </div>

              <Button type="submit" disabled={savingSettings} className="w-full gap-2">
                {savingSettings ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Simpan Pengaturan Toko
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Wallets Management */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Wallet className="h-4 w-4 text-primary" />
              Daftar Dompet Kas & Rekening Bank
            </CardTitle>
            <CardDescription>
              Kelola sumber kas untuk pembayaran penjualan dan pengeluaran operasional.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              {wallets.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between rounded-xl border p-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">{w.name}</p>
                      <Badge variant={w.is_active ? 'outline' : 'destructive'} className="text-[10px]">
                        {w.type}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      No. Rek/ID: {w.account_number || '-'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatRupiah(w.current_balance)}
                    </span>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDeleteWallet(w)}
                      className="h-8 w-8 text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddWallet} className="rounded-xl border border-dashed p-3.5 space-y-3 bg-muted/30">
              <p className="text-xs font-semibold">Tambah Dompet / Rekening Baru</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input
                  placeholder="Nama (mis. Bank Mandiri)"
                  value={newWalletName}
                  onChange={(e) => setNewWalletName(e.target.value)}
                  required
                />
                <Select value={newWalletType} onValueChange={setNewWalletType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Kas Tunai</SelectItem>
                    <SelectItem value="bank">Rekening Bank</SelectItem>
                    <SelectItem value="ewallet">QRIS / E-Wallet</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input
                  placeholder="Nomor Rekening (opsional)"
                  value={newWalletAcc}
                  onChange={(e) => setNewWalletAcc(e.target.value)}
                />
                <Input
                  type="number"
                  placeholder="Saldo Awal (Rp)"
                  value={newWalletBal}
                  onChange={(e) => setNewWalletBal(e.target.value)}
                  className="tabular-nums"
                />
              </div>
              <Button type="submit" size="sm" variant="outline" className="w-full gap-1.5">
                <Plus className="h-4 w-4" />
                Tambah Dompet
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
