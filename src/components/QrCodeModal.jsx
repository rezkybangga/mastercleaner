'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, ExternalLink, Printer, QrCode } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export function QrCodeModal({
  open,
  onOpenChange,
  path = '/portofolio',
  title = 'QR Barcode Publik MasterCleaner',
  subtitle = 'Scan barcode ini dari kamera HP untuk langsung membuka halaman publik.',
}) {
  const [fullUrl, setFullUrl] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const url = path.startsWith('http') ? path : `${window.location.origin}${path}`;
    setFullUrl(url);
    QRCode.toDataURL(url, {
      width: 480,
      margin: 2,
      color: {
        dark: '#064E3B',
        light: '#FFFFFF',
      },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [open, path]);

  const handleCopy = async () => {
    if (!fullUrl) return;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownloadCard = () => {
    if (!qrDataUrl) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 760;
      const ctx = canvas.getContext('2d');

      // White card background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Emerald header strip
      ctx.fillStyle = '#0D9668';
      ctx.fillRect(0, 0, canvas.width, 110);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MasterCleaner', canvas.width / 2, 54);

      ctx.font = '18px sans-serif';
      ctx.fillStyle = '#D1FAE5';
      ctx.fillText(title, canvas.width / 2, 86);

      // Draw QR image
      ctx.drawImage(img, 100, 145, 440, 440);

      // Footer label
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('Scan untuk Lihat di HP Anda', canvas.width / 2, 635);

      ctx.fillStyle = '#475569';
      ctx.font = '15px monospace';
      const displayUrl = fullUrl.length > 56 ? `${fullUrl.slice(0, 53)}...` : fullUrl;
      ctx.fillText(displayUrl, canvas.width / 2, 675);

      const link = document.createElement('a');
      link.download = `qr-mastercleaner-${path.replace(/[^a-z0-9]/gi, '-')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = qrDataUrl;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="no-print">
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-primary" />
            {title}
          </DialogTitle>
          <DialogDescription>{subtitle}</DialogDescription>
        </DialogHeader>

        <div className="print-surface flex flex-col items-center justify-center rounded-2xl border bg-white p-6 text-slate-900 shadow-inner">
          <p className="text-sm font-bold uppercase tracking-wide text-emerald-700">
            MasterCleaner
          </p>
          <p className="text-xs text-slate-500 mb-3 text-center">{title}</p>
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="QR Barcode MasterCleaner"
              className="h-56 w-56 rounded-xl border p-2 bg-white"
            />
          ) : (
            <div className="h-56 w-56 rounded-xl bg-slate-100 animate-pulse" />
          )}
          <p className="mt-3 text-center text-[11px] font-mono text-slate-600 break-all max-w-xs">
            {fullUrl}
          </p>
        </div>

        <DialogFooter className="no-print flex-col sm:flex-row gap-2">
          <Button type="button" variant="outline" onClick={handleCopy} className="gap-1.5 flex-1">
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Tersalin' : 'Salin Link'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => window.print()}
            className="gap-1.5"
          >
            <Printer className="h-4 w-4" />
            Cetak
          </Button>
          <Button type="button" onClick={handleDownloadCard} className="gap-1.5 flex-1">
            <Download className="h-4 w-4" />
            Download PNG
          </Button>
          <Button asChild type="button" variant="secondary" size="icon" title="Buka Halaman Publik">
            <a href={path} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4" />
            </a>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
