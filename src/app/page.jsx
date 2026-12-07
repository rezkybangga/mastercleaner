'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ThemeToggle } from '@/components/ThemeToggle';

function useTypewriterText(phrases, typingSpeed = 65, pauseMs = 1700) {
  const [text, setText] = useState('');
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const current = phrases[phraseIdx % phrases.length];
    let timeout;

    if (!deleting && text.length < current.length) {
      timeout = setTimeout(() => setText(current.slice(0, text.length + 1)), typingSpeed);
    } else if (!deleting && text.length === current.length) {
      timeout = setTimeout(() => setDeleting(true), pauseMs);
    } else if (deleting && text.length > 0) {
      timeout = setTimeout(() => setText(current.slice(0, text.length - 1)), typingSpeed / 2);
    } else {
      setDeleting(false);
      setPhraseIdx((i) => (i + 1) % phrases.length);
    }

    return () => clearTimeout(timeout);
  }, [text, deleting, phraseIdx, phrases, typingSpeed, pauseMs]);

  return text;
}

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState('');

  const emailPlaceholder = useTypewriterText([
    'admin',
    'admin@mastercleaner.id',
    'kasir@mastercleaner.id',
  ]);
  const passPlaceholder = useTypewriterText(['••••••', 'Masukkan password Anda...']);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => {
        if (res.ok && active) {
          router.replace('/dashboard');
        } else if (active) {
          setCheckingSession(false);
        }
      })
      .catch(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login gagal.');
      }
      router.replace('/dashboard');
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col justify-center overflow-hidden bg-background px-4 py-10">
      {/* Subtle Ambient Emerald Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-teal-500/15 blur-3xl" />
      </div>

      {/* Top Right Theme Switcher */}
      <div className="fixed right-4 top-4 z-20">
        <ThemeToggle showLabel />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {/* Left Brand Showcase */}
        <div className="text-center lg:text-left space-y-5 px-2">
          <div className="inline-flex items-center justify-center lg:justify-start">
            <div className="relative">
              <div className="pulse-ring absolute inset-0 rounded-2xl bg-emerald-500/35" />
              <div className="logo-float relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 text-white shadow-xl shadow-emerald-600/30">
                <div className="logo-shine pointer-events-none absolute inset-y-0 w-8 bg-white/30 blur-[2px]" />
                <Sparkles className="h-8 w-8 relative z-10" />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <ShieldCheck className="h-3.5 w-3.5" />
              Sistem Usaha Pembersih Terpadu
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              <span className="text-gradient-flow bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-400 bg-clip-text text-transparent">
                MasterCleaner
              </span>
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground max-w-md mx-auto lg:mx-0">
              Catat keluar masuk keuangan, cetak nota penjualan thermal/A4, kelola data pelanggan,
              pantau stok produk, dan cek laporan laba rugi otomatis.
            </p>
          </div>

          <div className="hidden sm:grid grid-cols-2 gap-3 text-left max-w-md mx-auto lg:mx-0">
            {[
              'Arus Kas & Foto Struk',
              'Cetak Nota Thermal & WA',
              'Stok Produk Real-time',
              'Laporan Laba Rugi SQL',
            ].map((feat) => (
              <div
                key={feat}
                className="flex items-center gap-2 rounded-xl border bg-card/70 px-3 py-2 text-xs font-medium shadow-xs"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Login Card */}
        <Card className="w-full max-w-md mx-auto border-border/80 bg-card/95 backdrop-blur-md shadow-2xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-xl font-bold">Masuk ke MasterCleaner</CardTitle>
            <CardDescription>
              Gunakan akun admin atau staf Anda untuk mengakses dashboard usaha.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="identifier">Username atau Email</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="identifier"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="pl-9"
                    autoComplete="username"
                    required
                  />
                  {!identifier && (
                    <span className="pointer-events-none absolute left-9 top-1/2 -translate-y-1/2 text-sm text-muted-foreground/70 flex items-center">
                      <span>{emailPlaceholder}</span>
                      <span className="caret-blink ml-0.5 inline-block h-4 w-[2px] bg-primary" />
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9 pr-10"
                    autoComplete="current-password"
                    required
                  />
                  {!password && (
                    <span className="pointer-events-none absolute left-9 top-1/2 -translate-y-1/2 text-sm text-muted-foreground/70 flex items-center">
                      <span>{passPlaceholder}</span>
                      <span className="caret-blink ml-0.5 inline-block h-4 w-[2px] bg-primary" />
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label="Tampilkan atau sembunyikan password"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" className="w-full h-11 font-semibold gap-2" disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                Masuk Sekarang
              </Button>

              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-muted-foreground flex items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-foreground">Akun Admin Default:</span>{' '}
                  <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-primary">
                    admin
                  </code>{' '}
                  /{' '}
                  <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-primary">
                    qwerty
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier('admin');
                    setPassword('qwerty');
                  }}
                  className="shrink-0 font-semibold text-primary hover:underline"
                >
                  Isi Otomatis
                </button>
              </div>

              <p className="text-center text-xs text-muted-foreground pt-1">
                Belum punya akun kasir/staf?{' '}
                <Link href="/register" className="font-semibold text-primary hover:underline">
                  Daftar di sini
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
