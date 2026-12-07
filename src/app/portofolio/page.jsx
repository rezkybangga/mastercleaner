'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Images,
  Loader2,
  MessageCircle,
  Package,
  QrCode,
  Search,
  Sparkles,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ThemeToggle } from '@/components/ThemeToggle';
import { QrCodeModal } from '@/components/QrCodeModal';
import { formatDate } from '@/lib/utils';

export default function PublicPortfolioPage() {
  const [portfolios, setPortfolios] = useState([]);
  const [categories, setCategories] = useState([]);
  const [store, setStore] = useState({ store_name: 'MasterCleaner' });
  const [loading, setLoading] = useState(true);

  const [selectedCat, setSelectedCat] = useState('all');
  const [search, setSearch] = useState('');
  const [activeItem, setActiveItem] = useState(null);
  const [qrOpen, setQrOpen] = useState(false);

  useEffect(() => {
    fetch('/api/public/portfolio', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        const list = data.portfolios || [];
        setPortfolios(list);
        setCategories(data.categories || []);
        if (data.storeSettings) setStore(data.storeSettings);

        // Deep-link support: /portofolio?item=123
        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          const itemId = params.get('item');
          if (itemId) {
            const match = list.find((p) => String(p.id) === String(itemId));
            if (match) setActiveItem(match);
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return portfolios.filter((p) => {
      const catMatch = selectedCat === 'all' || p.category === selectedCat;
      const qMatch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [portfolios, selectedCat, search]);

  const rawPhone = String(store?.phone || '').replace(/\D/g, '');
  const waPhone = rawPhone.startsWith('0') ? `62${rawPhone.slice(1)}` : rawPhone;
  const waHref = waPhone
    ? `https://wa.me/${waPhone}?text=${encodeURIComponent(
        `Halo ${store?.store_name || 'MasterCleaner'}, saya tertarik setelah melihat portofolio Anda.`
      )}`
    : null;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Sticky Public Navbar */}
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto max-w-6xl flex h-16 items-center justify-between gap-3 px-4">
          <Link href="/portofolio" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm sm:text-base font-bold leading-tight">
                {store?.store_name || 'MasterCleaner'}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">Portofolio Resmi</p>
            </div>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href="/katalog">
                <Package className="h-4 w-4 text-primary" />
                <span className="hidden sm:inline">Katalog Ready</span>
                <span className="sm:hidden">Katalog</span>
              </Link>
            </Button>
            <Button size="icon" variant="outline" onClick={() => setQrOpen(true)} title="QR Code">
              <QrCode className="h-4 w-4" />
            </Button>
            <ThemeToggle />
            <Button asChild size="sm" variant="ghost" className="hidden sm:inline-flex">
              <Link href="/">Login</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8 space-y-6">
        {/* Hero Banner */}
        <section className="rounded-2xl border bg-gradient-to-br from-emerald-600/12 via-teal-500/5 to-transparent p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <Badge variant="success" className="mb-1">
              Portofolio & Dokumentasi Hasil
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Galeri Hasil Kerja {store?.store_name || 'MasterCleaner'}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
              {store?.tagline || 'Solusi Produk Pembersih Berkualitas & Higienis'} — Lihat bukti
              nyata hasil pembersihan & penggunaan produk kami.
            </p>
          </div>
          {waHref && (
            <Button asChild className="gap-2 shrink-0">
              <a href={waHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" />
                Konsultasi via WhatsApp
              </a>
            </Button>
          )}
        </section>

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <Button
              size="sm"
              variant={selectedCat === 'all' ? 'default' : 'outline'}
              onClick={() => setSelectedCat('all')}
              className="shrink-0 rounded-full h-8 text-xs"
            >
              Semua ({portfolios.length})
            </Button>
            {categories.map((cat) => (
              <Button
                key={cat}
                size="sm"
                variant={selectedCat === cat ? 'default' : 'outline'}
                onClick={() => setSelectedCat(cat)}
                className="shrink-0 rounded-full h-8 text-xs"
              >
                {cat}
              </Button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cari portofolio..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
        </div>

        {/* Gallery Grid */}
        {loading ? (
          <div className="flex h-56 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center space-y-2">
              <Images className="h-12 w-12 mx-auto text-muted-foreground/40" />
              <p className="text-sm font-semibold">Belum ada foto portofolio yang ditampilkan</p>
              <p className="text-xs text-muted-foreground">
                Silakan cek kembali nanti atau lihat daftar produk ready di Katalog.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((item) => (
              <Card
                key={item.id}
                onClick={() => setActiveItem(item)}
                className="group overflow-hidden cursor-pointer transition-all hover:shadow-lg hover:border-primary/40"
              >
                <div className="relative aspect-[4/3] bg-muted overflow-hidden">
                  <img
                    src={item.image_url}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <Badge className="absolute top-3 left-3 bg-black/65 text-white border-0 backdrop-blur-sm">
                    {item.category}
                  </Badge>
                </div>
                <CardContent className="p-4 space-y-1.5">
                  <h2 className="font-bold text-base line-clamp-1 group-hover:text-primary transition-colors">
                    {item.title}
                  </h2>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {item.description || 'Dokumentasi hasil pembersihan MasterCleaner.'}
                  </p>
                  <p className="text-[11px] text-muted-foreground pt-1">
                    {formatDate(item.created_at)}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>

      <footer className="border-t py-5 text-center text-xs text-muted-foreground px-4">
        © {new Date().getFullYear()} {store?.store_name || 'MasterCleaner'} •{' '}
        {store?.address || 'Indonesia'} • Telp: {store?.phone || '-'}
      </footer>

      {/* Lightbox Modal */}
      <Dialog open={Boolean(activeItem)} onOpenChange={(o) => !o && setActiveItem(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{activeItem?.title}</DialogTitle>
            <DialogDescription>
              {activeItem?.category} • {formatDate(activeItem?.created_at)}
            </DialogDescription>
          </DialogHeader>
          {activeItem && (
            <div className="space-y-3">
              <img
                src={activeItem.image_url}
                alt={activeItem.title}
                className="w-full max-h-[65vh] rounded-xl object-contain bg-muted"
              />
              {activeItem.description && (
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {activeItem.description}
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <QrCodeModal
        open={qrOpen}
        onOpenChange={setQrOpen}
        path="/portofolio"
        title="QR Portofolio Publik MasterCleaner"
      />
    </div>
  );
}
