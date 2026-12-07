'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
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
import { ThemeToggle } from '@/components/ThemeToggle';
import { QrCodeModal } from '@/components/QrCodeModal';
import { formatRupiah } from '@/lib/utils';

export default function PublicCatalogPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [store, setStore] = useState({ store_name: 'MasterCleaner' });
  const [loading, setLoading] = useState(true);

  const [selectedCat, setSelectedCat] = useState('all');
  const [search, setSearch] = useState('');
  const [qrOpen, setQrOpen] = useState(false);

  useEffect(() => {
    fetch('/api/public/catalog', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        setProducts(data.products || []);
        setCategories(data.categories || []);
        if (data.storeSettings) setStore(data.storeSettings);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const catMatch = selectedCat === 'all' || p.category === selectedCat;
      const qMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [products, selectedCat, search]);

  const rawPhone = String(store?.phone || '').replace(/\D/g, '');
  const waPhone = rawPhone.startsWith('0') ? `62${rawPhone.slice(1)}` : rawPhone;

  const buildOrderLink = (prod) => {
    const text = `Halo ${store?.store_name || 'MasterCleaner'}, saya ingin memesan produk:\n• ${
      prod.name
    } (${formatRupiah(prod.sell_price)} / ${prod.unit})\nApakah masih tersedia?`;
    return waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Sticky Public Navbar */}
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto max-w-6xl flex h-16 items-center justify-between gap-3 px-4">
          <Link href="/katalog" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm sm:text-base font-bold leading-tight">
                {store?.store_name || 'MasterCleaner'}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">Katalog Produk Ready</p>
            </div>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href="/portofolio">
                <Images className="h-4 w-4 text-primary" />
                <span className="hidden sm:inline">Portofolio</span>
                <span className="sm:hidden">Galeri</span>
              </Link>
            </Button>
            <Button size="icon" variant="outline" onClick={() => setQrOpen(true)} title="QR Katalog">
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
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {products.length} Produk Ready Stock Hari Ini
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Katalog Pembersih {store?.store_name || 'MasterCleaner'}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
              {store?.tagline || 'Solusi Produk Pembersih Berkualitas & Higienis'} — Semua produk
              di bawah ini ready stok dan siap kirim.
            </p>
          </div>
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
              Semua ({products.length})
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
              placeholder="Cari produk pembersih..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="flex h-56 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center space-y-2">
              <Package className="h-12 w-12 mx-auto text-muted-foreground/40" />
              <p className="text-sm font-semibold">Produk tidak ditemukan</p>
              <p className="text-xs text-muted-foreground">
                Coba kata kunci lain atau pilih kategori Semua.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((prod) => (
              <Card
                key={prod.id}
                className="overflow-hidden flex flex-col transition-all hover:shadow-lg hover:border-primary/40"
              >
                <div className="relative aspect-[4/3] bg-muted/60 overflow-hidden flex items-center justify-center">
                  {prod.image_url ? (
                    <img
                      src={prod.image_url}
                      alt={prod.name}
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 text-emerald-700/50 dark:text-emerald-300/40">
                      <Sparkles className="h-12 w-12" />
                      <span className="text-xs font-medium">{prod.category}</span>
                    </div>
                  )}
                  <Badge className="absolute top-3 left-3 bg-black/65 text-white border-0 backdrop-blur-sm">
                    {prod.category}
                  </Badge>
                  <Badge
                    variant="success"
                    className="absolute top-3 right-3 shadow-sm backdrop-blur-sm tabular-nums"
                  >
                    Ready: {prod.stock} {prod.unit}
                  </Badge>
                </div>

                <CardContent className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-mono text-muted-foreground">{prod.sku}</p>
                    <h2 className="font-bold text-base leading-snug">{prod.name}</h2>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {prod.description || 'Produk pembersih berkualitas dari MasterCleaner.'}
                    </p>
                  </div>

                  <div className="pt-2 border-t flex items-center justify-between gap-3">
                    <div className="tabular-nums">
                      <p className="text-lg font-extrabold text-primary">
                        {formatRupiah(prod.sell_price)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">per {prod.unit}</p>
                    </div>
                    <Button asChild size="sm" className="gap-1.5 shrink-0">
                      <a href={buildOrderLink(prod)} target="_blank" rel="noopener noreferrer">
                        <MessageCircle className="h-4 w-4" />
                        Pesan WA
                      </a>
                    </Button>
                  </div>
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

      <QrCodeModal
        open={qrOpen}
        onOpenChange={setQrOpen}
        path="/katalog"
        title="QR Katalog Produk Ready MasterCleaner"
      />
    </div>
  );
}
