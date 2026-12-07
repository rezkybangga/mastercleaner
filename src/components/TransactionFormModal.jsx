'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowDownLeft,
  ArrowUpRight,
  Camera,
  ImagePlus,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { formatRupiah, toLocalDateInput } from '@/lib/utils';

export async function compressReceiptImage(fileOrBlob, maxDim = 1024, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Gagal memproses gambar struk.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(fileOrBlob);
  });
}

export async function captureVideoFrameAsReceipt(videoEl, maxDim = 1024, quality = 0.75) {
  if (!videoEl || !videoEl.videoWidth) {
    throw new Error('Kamera belum siap untuk mengambil gambar.');
  }
  let width = videoEl.videoWidth;
  let height = videoEl.videoHeight;
  if (width > maxDim || height > maxDim) {
    if (width > height) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    } else {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(videoEl, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

const DEFAULT_CATEGORIES = {
  income: ['Penjualan Produk', 'Pendapatan Jasa', 'Investasi / Modal', 'Pendapatan Lain-lain'],
  expense: [
    'Bahan Baku & Kemasan',
    'Gaji & Upah',
    'Listrik, Air & Internet',
    'Sewa & Operasional',
    'Transportasi & Pengiriman',
    'Promosi & Marketing',
    'Beban Lainnya',
  ],
  transfer: ['Transfer Antar Dompet'],
};

export function TransactionFormModal({
  open,
  onOpenChange,
  initialData = null,
  wallets = [],
  accounts = [],
  onSaved,
}) {
  const [type, setType] = useState('income');
  const [walletId, setWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [transactionDate, setTransactionDate] = useState(toLocalDateInput());
  const [description, setDescription] = useState('');
  const [receiptImage, setReceiptImage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Camera capture states
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const galleryInputRef = useRef(null);
  const fallbackCameraInputRef = useRef(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }

    setError('');
    if (initialData) {
      setType(initialData.type || 'income');
      setWalletId(String(initialData.wallet_id || wallets[0]?.id || ''));
      setToWalletId(String(initialData.to_wallet_id || wallets[1]?.id || ''));
      setAccountId(initialData.account_id ? String(initialData.account_id) : '');
      setCategory(initialData.category || '');
      setAmount(String(initialData.amount || ''));
      setTransactionDate(
        initialData.transaction_date
          ? toLocalDateInput(initialData.transaction_date)
          : toLocalDateInput()
      );
      setDescription(initialData.description || '');
      setReceiptImage(initialData.receipt_image || '');
    } else {
      setType('income');
      setWalletId(String(wallets[0]?.id || '1'));
      setToWalletId(String(wallets[1]?.id || wallets[0]?.id || ''));
      setAccountId('');
      setCategory(DEFAULT_CATEGORIES.income[0]);
      setAmount('');
      setTransactionDate(toLocalDateInput());
      setDescription('');
      setReceiptImage('');
    }
  }, [open, initialData, wallets]);

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    setCategory(DEFAULT_CATEGORIES[nextType]?.[0] || '');
    setAccountId('');
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressReceiptImage(file);
      setReceiptImage(compressed);
      setError('');
    } catch (err) {
      setError(err.message);
    }
    e.target.value = '';
  };

  const handleOpenCamera = async () => {
    setError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      fallbackCameraInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      fallbackCameraInputRef.current?.click();
    }
  };

  const handleCapturePhoto = async () => {
    try {
      const dataUrl = await captureVideoFrameAsReceipt(videoRef.current);
      setReceiptImage(dataUrl);
      stopCamera();
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredAccounts = accounts.filter((a) =>
    type === 'income' ? a.type === 'revenue' : type === 'expense' ? a.type === 'expense' || a.type === 'cogs' : false
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const numAmount = Number(amount);
    if (!walletId || Number.isNaN(numAmount) || numAmount <= 0) {
      setError('Pilih dompet/kas dan masukkan nominal lebih dari Rp 0.');
      return;
    }

    setSubmitting(true);
    try {
      const url = initialData?.id ? `/api/transactions/${initialData.id}` : '/api/transactions';
      const method = initialData?.id ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          wallet_id: Number(walletId),
          to_wallet_id: type === 'transfer' ? Number(toWalletId) : null,
          account_id: accountId ? Number(accountId) : null,
          category: category || DEFAULT_CATEGORIES[type][0],
          amount: numAmount,
          transaction_date: transactionDate,
          description,
          receipt_image: receiptImage || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan transaksi.');

      onOpenChange(false);
      onSaved?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const approxKb = receiptImage ? Math.round((receiptImage.length * 3) / 4 / 1024) : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {initialData?.id ? 'Edit Transaksi Keuangan' : 'Catat Transaksi Keuangan'}
          </DialogTitle>
          <DialogDescription>
            Catat pemasukan, pengeluaran operasional, atau transfer antar kas/bank MasterCleaner.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Type Selector */}
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-muted p-1">
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs sm:text-sm font-medium transition-all ${
                type === 'income'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <ArrowDownLeft className="h-4 w-4" />
              Pemasukan
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs sm:text-sm font-medium transition-all ${
                type === 'expense'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <ArrowUpRight className="h-4 w-4" />
              Pengeluaran
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('transfer')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs sm:text-sm font-medium transition-all ${
                type === 'transfer'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <ArrowLeftRight className="h-4 w-4" />
              Transfer
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{type === 'transfer' ? 'Dari Dompet / Kas' : 'Dompet / Rekening'}</Label>
              <Select value={walletId} onValueChange={setWalletId}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Dompet" />
                </SelectTrigger>
                <SelectContent>
                  {wallets.map((w) => (
                    <SelectItem key={w.id} value={String(w.id)}>
                      {w.name} ({formatRupiah(w.current_balance)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {type === 'transfer' ? (
              <div className="space-y-1.5">
                <Label>Ke Dompet / Kas</Label>
                <Select value={toWalletId} onValueChange={setToWalletId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Tujuan" />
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
            ) : (
              <div className="space-y-1.5">
                <Label>Akun Akuntansi</Label>
                <Select
                  value={accountId || 'custom'}
                  onValueChange={(val) => {
                    if (val === 'custom') {
                      setAccountId('');
                    } else {
                      setAccountId(val);
                      const found = filteredAccounts.find((a) => String(a.id) === val);
                      if (found) setCategory(found.name);
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Akun Laba Rugi" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="custom">-- Kategori Manual --</SelectItem>
                    {filteredAccounts.map((a) => (
                      <SelectItem key={a.id} value={String(a.id)}>
                        {a.code} - {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Nominal (Rp)</Label>
              <Input
                type="number"
                min="1"
                step="any"
                placeholder="Contoh: 150000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="tabular-nums font-semibold"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Tanggal</Label>
              <Input
                type="date"
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                required
              />
            </div>
          </div>

          {type !== 'transfer' && (
            <div className="space-y-1.5">
              <Label>Kategori</Label>
              <Input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Contoh: Bahan Baku Botol & Sabun"
                list="mc-category-suggestions"
              />
              <datalist id="mc-category-suggestions">
                {(DEFAULT_CATEGORIES[type] || []).map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Keterangan / Catatan</Label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Catatan transaksi..."
            />
          </div>

          {/* Receipt Upload / Camera Capture */}
          <div className="space-y-2 rounded-xl border border-dashed p-3 bg-muted/30">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-xs font-semibold">Foto Struk / Bukti Transaksi (Opsional)</Label>
              {receiptImage && (
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                  Terkompresi ~{approxKb} KB
                </span>
              )}
            </div>

            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <input
              ref={fallbackCameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleFileChange}
            />

            {!cameraOpen && (
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex-1 min-w-[130px]"
                >
                  <ImagePlus className="h-4 w-4 text-primary" />
                  Pilih dari Galeri
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleOpenCamera}
                  className="flex-1 min-w-[130px]"
                >
                  <Camera className="h-4 w-4 text-primary" />
                  Ambil Foto Kamera
                </Button>
              </div>
            )}

            {cameraOpen && (
              <div className="space-y-2">
                <div className="relative overflow-hidden rounded-xl bg-black aspect-video">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button type="button" size="sm" onClick={handleCapturePhoto} className="flex-1">
                    <Camera className="h-4 w-4" />
                    Jepret Struk
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={stopCamera}>
                    <X className="h-4 w-4" />
                    Batal
                  </Button>
                </div>
              </div>
            )}

            {receiptImage && !cameraOpen && (
              <div className="relative mt-2 inline-block">
                <img
                  src={receiptImage}
                  alt="Preview struk"
                  className="max-h-40 rounded-lg border object-contain bg-background"
                />
                <button
                  type="button"
                  onClick={() => setReceiptImage('')}
                  className="absolute -right-2 -top-2 rounded-full bg-destructive p-1 text-white shadow-md hover:bg-destructive/90"
                  title="Hapus foto"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {initialData?.id ? 'Simpan Perubahan' : 'Simpan Transaksi'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
