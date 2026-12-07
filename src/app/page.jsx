'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Eye,
  EyeOff,
  Images,
  Loader2,
  Lock,
  LogIn,
  Package,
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
    'Masukkan username Anda...',
    'nama@mastercleaner.id',
  ]);
  const passPlaceholder = useTypewriterText(['••••••••', 'Masukkan password Anda...']);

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
    <div className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-background px-4 py-10">
      {/* Subtle Ambient Emerald Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-teal-500/15 blur-3xl" />
      </div>

      {/* Top Right Theme Switcher */}
      <div className="fixed right-4 top-4 z-20">
        <ThemeToggle showLabel />
      </div>

      {/* Single Centered Compact Column */}
      <div className="relative z-10 w-full max-w-md mx-auto space-y-6">
        {/* Centered Animated Brand Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="relative">
            <div className="pulse-ring absolute inset-0 rounded-2xl bg-emerald-500/35" />
            <div className="logo-float relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 text-white shadow-xl shadow-emerald-600/30">
              <div className="logo-shine pointer-events-none absolute inset-y-0 w-8 bg-white/30 blur-[2px]" />
              <Sparkles className="h-8 w-8 relative z-10" />
            </div>
          </div>

          <div className="space-y-1">
            <h1 className="text-3xl font-extrabold tracking-tight">
              <span className="text-gradient-flow bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-400 bg-clip-text text-transparent">
                MasterCleaner
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Keuangan, Kasir Nota, Stok & Akuntansi Usaha Pembersih
            </p>
          </div>
        </div>

        {/* Login Card */}
        <Card className="w-full border-border/80 bg-card/95 backdrop-blur-md shadow-2xl">
          <CardHeader className="space-y-1 text-center pb-4">
            <CardTitle className="text-lg font-bold">Masuk ke Akun Anda</CardTitle>
            <CardDescription>
              Silakan masukkan username atau email dan password Anda.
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

              <p className="text-center text-xs text-muted-foreground pt-1">
                Belum punya akun kasir/staf?{' '}
                <Link href="/register" className="font-semibold text-primary hover:underline">
                  Daftar di sini
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>

        {/* Compact Public Showcase Links */}
        <div className="grid grid-cols-2 gap-2.5">
          <Button asChild variant="outline" size="sm" className="h-10 gap-2 bg-card/80">
            <Link href="/katalog">
              <Package className="h-4 w-4 text-primary" />
              Katalog Ready
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="h-10 gap-2 bg-card/80">
            <Link href="/portofolio">
              <Images className="h-4 w-4 text-primary" />
              Portofolio
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
