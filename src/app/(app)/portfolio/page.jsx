'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Camera,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  Images,
  Loader2,
  Plus,
  QrCode,
  Trash2,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { QrCodeModal } from '@/components/QrCodeModal';
import { compressImageFile } from '@/lib/image-utils';
import { formatDate } from '@/lib/utils';

export default function PortfolioAdminPage() {
  const [portfolios, setPortfolios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mainQrUrl, setMainQrUrl] = useState('');
  const [publicUrl, setPublicUrl] = useState('/portofolio');
  const [copied, setCopied] = useState(false);

  // QR Modal
  const [qrOpen, setQrOpen] = useState(false);
  const [qrPath, setQrPath] = useState('/portofolio');
  const [qrTitle, setQrTitle] = useState('Portofolio Publik MasterCleaner');

  // Upload / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Pembersihan Lantai');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const galleryInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const loadPortfolios = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/portfolios', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setPortfolios(data.portfolios || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortfolios();
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}/portofolio`;
      setPublicUrl(url);
      QRCode.toDataURL(url, {
        width: 240,
        margin: 1,
        color: { dark: '#064E3B', light: '#FFFFFF' },
      })
        .then(setMainQrUrl)
        .catch(() => {});
    }
  }, [loadPortfolios]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setCategory('Pembersihan Lantai');
    setDescription('');
    setImageUrl('');
    setIsPublished(true);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setTitle(item.title || '');
    setCategory(item.category || 'Hasil Pembersihan');
    setDescription(item.description || '');
    setImageUrl(item.image_url || '');
    setIsPublished(Boolean(item.is_published));
    setFormError('');
    setFormOpen(true);
  };

  const handleImagePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1200, 0.78);
      setImageUrl(compressed);
      setFormError('');
    } catch (err) {
      setFormError(err.message);
    }
    e.target.value = '';
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!imageUrl) {
      setFormError('Silakan unggah foto portofolio terlebih dahulu.');
      return;
    }

    setSaving(true);
    try {
      const url = editing ? `/api/portfolios/${editing.id}` : '/api/portfolios';
      const method = editing ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          category,
          description,
          image_url: imageUrl,
          is_published: isPublished,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan portofolio.');
      setFormOpen(false);
      loadPortfolios();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (item) => {
    const res = await fetch(`/api/portfolios/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_published: !item.is_published }),
    });
    if (res.ok) loadPortfolios();
  };

  const handleDelete = async (item) => {
    if (!confirm(`Hapus foto portofolio "${item.title}"?`)) return;
    const res = await fetch(`/api/portfolios/${item.id}`, { method: 'DELETE' });
    if (res.ok) loadPortfolios();
  };

  const handleCopyMainUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight">Portofolio & Barcode QR Publik</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Upload foto hasil kerja atau testimoni produk MasterCleaner untuk tampil di halaman
            publik dan barcode QR.
          </p>
        </div>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="h-4 w-4" />
          Upload Foto Portofolio
        </Button>
      </div>

      {/* Live Public QR Code Banner */}
      <Card className="border-emerald-500/25 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent">
        <CardContent className="p-5 flex flex-col sm:flex-row items-center gap-5">
          <div className="shrink-0 rounded-2xl border bg-white p-2.5 shadow-sm">
            {mainQrUrl ? (
              <img
                src={mainQrUrl}
                alt="QR Code Portofolio Publik"
                className="h-28 w-28 object-contain"
              />
            ) : (
              <div className="h-28 w-28 animate-pulse rounded-xl bg-muted" />
            )}
          </div>
          <div className="flex-1 text-center sm:text-left space-y-2 min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
              <QrCode className="h-3.5 w-3.5" />
              Barcode Portofolio Siap Scan
            </div>
            <h3 className="text-base font-bold">
              Bagikan Galeri Portofolio MasterCleaner ke Pelanggan
            </h3>
            <p className="text-xs text-muted-foreground font-mono break-all">{publicUrl}</p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <Button
                size="sm"
                onClick={() => {
                  setQrPath('/portofolio');
                  setQrTitle('Portofolio Publik MasterCleaner');
                  setQrOpen(true);
                }}
                className="gap-1.5"
              >
                <QrCode className="h-4 w-4" />
                Download / Cetak QR
              </Button>
              <Button size="sm" variant="outline" onClick={handleCopyMainUrl} className="gap-1.5">
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied ? 'Link Disalin' : 'Salin Link'}
              </Button>
              <Button asChild size="sm" variant="outline" className="gap-1.5">
                <a href="/portofolio" target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" />
                  Buka Halaman Publik
                </a>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Portfolio Grid */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
        </div>
      ) : portfolios.length === 0 ? (
        <Card>
          <CardContent className="py-14 text-center space-y-3">
            <Images className="h-12 w-12 mx-auto text-muted-foreground/40" />
            <div className="space-y-1">
              <p className="text-sm font-semibold">Belum ada foto portofolio yang diunggah</p>
              <p className="text-xs text-muted-foreground">
                Klik tombol Upload Foto Portofolio untuk mulai menampilkan hasil pembersihan di QR
                publik.
              </p>
            </div>
            <Button size="sm" onClick={openCreate}>
              Upload Foto Pertama
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {portfolios.map((item) => (
            <Card key={item.id} className="overflow-hidden flex flex-col">
              <div className="relative aspect-[4/3] bg-muted overflow-hidden">
                <img
                  src={item.image_url}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                />
                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                  <Badge className="bg-black/65 text-white border-0 backdrop-blur-sm">
                    {item.category}
                  </Badge>
                </div>
                <div className="absolute top-2.5 right-2.5">
                  <Badge variant={item.is_published ? 'success' : 'secondary'}>
                    {item.is_published ? 'Publik' : 'Draft'}
                  </Badge>
                </div>
              </div>
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-base line-clamp-1">{item.title}</CardTitle>
                <CardDescription className="text-xs">
                  {formatDate(item.created_at)}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-0 flex-1 flex flex-col justify-between gap-3">
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {item.description || 'Dokumentasi hasil pembersihan MasterCleaner.'}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 border-t pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setQrPath(`/portofolio?item=${item.id}`);
                      setQrTitle(item.title);
                      setQrOpen(true);
                    }}
                    className="h-8 gap-1 flex-1"
                  >
                    <QrCode className="h-3.5 w-3.5 text-primary" />
                    QR Foto
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleTogglePublish(item)}
                    title={item.is_published ? 'Sembunyikan dari publik' : 'Tampilkan di publik'}
                    className="h-8 w-8"
                  >
                    {item.is_published ? (
                      <Eye className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => openEdit(item)}
                    className="h-8 w-8"
                  >
                    <Edit3 className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleDelete(item)}
                    className="h-8 w-8 text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Upload / Edit Portfolio Modal */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? 'Edit Foto Portofolio' : 'Upload Foto Portofolio Baru'}
            </DialogTitle>
            <DialogDescription>
              Foto akan otomatis dikompresi agar cepat dibuka ketika pelanggan men-scan QR barcode.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3.5">
            {formError && (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}

            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImagePick}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleImagePick}
            />

            <div className="rounded-xl border border-dashed p-3 bg-muted/30 space-y-2.5">
              <Label className="text-xs font-semibold">Foto Portofolio</Label>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex-1 gap-1.5"
                >
                  <ImagePlus className="h-4 w-4 text-primary" />
                  Pilih dari Galeri
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex-1 gap-1.5"
                >
                  <Camera className="h-4 w-4 text-primary" />
                  Ambil Foto Kamera
                </Button>
              </div>
              {imageUrl && (
                <div className="relative mt-2">
                  <img
                    src={imageUrl}
                    alt="Preview portofolio"
                    className="w-full max-h-52 rounded-xl object-cover border"
                  />
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="absolute right-2 top-2 rounded-full bg-destructive p-1.5 text-white shadow-md"
                    title="Hapus foto"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-1">
              <Label>Judul Portofolio</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Pembersihan Kerak Kamar Mandi Villa"
                required
              />
            </div>

            <div className="space-y-1">
              <Label>Kategori</Label>
              <Input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                list="mc-portfolio-cat"
              />
              <datalist id="mc-portfolio-cat">
                <option value="Pembersihan Lantai" />
                <option value="Kamar Mandi & Kerak" />
                <option value="Dapur & Restoran" />
                <option value="Laundry & Karpet" />
                <option value="Testimoni Pelanggan" />
              </datalist>
            </div>

            <div className="space-y-1">
              <Label>Deskripsi / Keterangan (Opsional)</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Produk yang dipakai, hasil before-after, atau lokasi..."
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="accent-primary"
              />
              Tampilkan di halaman Portofolio Publik & Barcode QR
            </label>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan Portofolio
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <QrCodeModal
        open={qrOpen}
        onOpenChange={setQrOpen}
        path={qrPath}
        title={qrTitle}
        subtitle="Scan QR barcode ini untuk melihat portofolio MasterCleaner tanpa perlu login."
      />
    </div>
  );
}
