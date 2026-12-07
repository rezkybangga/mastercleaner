'use client';

import React, { useState } from 'react';
import { MessageCircle, Printer, Receipt } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { formatDateTime, formatRupiah } from '@/lib/utils';

export function PrintReceiptModal({ open, onOpenChange, sale, items = [], storeSettings = {} }) {
  const [paperMode, setPaperMode] = useState('80mm'); // '58mm' | '80mm' | 'a4'

  if (!sale) return null;

  const storeName = storeSettings?.store_name || 'MasterCleaner';
  const tagline = storeSettings?.tagline || 'Solusi Produk Pembersih Berkualitas';
  const storePhone = storeSettings?.phone || '-';
  const storeAddress = storeSettings?.address || '-';
  const footerText =
    storeSettings?.receipt_footer || 'Terima kasih telah berbelanja di MasterCleaner!';

  const remaining = Math.max(0, Number(sale.total_amount || 0) - Number(sale.paid_amount || 0));

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = () => {
    const lines = [
      `*NOTA PENJUALAN - ${storeName}*`,
      `No: ${sale.invoice_number}`,
      `Tanggal: ${formatDateTime(sale.sale_date)}`,
      `Pelanggan: ${sale.customer_name}`,
      '--------------------------------',
      ...items.map(
        (it) =>
          `• ${it.product_name} (${it.quantity} ${it.unit} x ${formatRupiah(
            it.unit_price
          )}) = ${formatRupiah(it.subtotal)}`
      ),
      '--------------------------------',
      `Subtotal: ${formatRupiah(sale.subtotal)}`,
      Number(sale.discount) > 0 ? `Diskon: -${formatRupiah(sale.discount)}` : null,
      Number(sale.shipping_cost) > 0 ? `Ongkir: ${formatRupiah(sale.shipping_cost)}` : null,
      Number(sale.tax_amount) > 0 ? `Pajak: ${formatRupiah(sale.tax_amount)}` : null,
      `*TOTAL: ${formatRupiah(sale.total_amount)}*`,
      `Dibayar (${sale.payment_method}): ${formatRupiah(sale.paid_amount)}`,
      remaining > 0 ? `Sisa Tagihan: ${formatRupiah(remaining)}` : `Status: LUNAS`,
      '',
      footerText,
    ]
      .filter(Boolean)
      .join('\n');

    const rawPhone = String(sale.customer_phone || '').replace(/\D/g, '');
    const waPhone = rawPhone.startsWith('0') ? `62${rawPhone.slice(1)}` : rawPhone;
    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(lines)}`
      : `https://wa.me/?text=${encodeURIComponent(lines)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const widthClass =
    paperMode === '58mm'
      ? 'max-w-[260px] text-[11px]'
      : paperMode === '80mm'
      ? 'max-w-[340px] text-xs'
      : 'max-w-2xl text-sm';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader className="no-print">
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-primary" />
            Pratinjau & Cetak Nota Penjualan
          </DialogTitle>
          <DialogDescription>
            Pilih ukuran kertas struk thermal (58mm / 80mm) atau invoice A4 sebelum mencetak.
          </DialogDescription>
        </DialogHeader>

        {/* Paper Format Switcher */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted p-1.5">
          <div className="flex items-center gap-1">
            {[
              { id: '58mm', label: 'Thermal 58mm' },
              { id: '80mm', label: 'Thermal 80mm' },
              { id: 'a4', label: 'Invoice A4' },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setPaperMode(mode.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  paperMode === mode.id
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
          <span className="px-2 text-xs text-muted-foreground font-mono">
            {sale.invoice_number}
          </span>
        </div>

        {/* Printable Receipt Surface */}
        <div className="flex justify-center overflow-x-auto py-2">
          <div
            className={`print-surface w-full ${widthClass} rounded-xl border bg-white text-slate-900 p-5 shadow-sm font-mono`}
          >
            {/* Header */}
            <div className="text-center border-b border-dashed border-slate-300 pb-3 mb-3">
              <p className="text-base font-bold tracking-tight uppercase">{storeName}</p>
              <p className="text-[11px] text-slate-600">{tagline}</p>
              <p className="text-[11px] text-slate-600 mt-1">{storeAddress}</p>
              <p className="text-[11px] text-slate-600">Telp/WA: {storePhone}</p>
            </div>

            {/* Meta */}
            <div className="space-y-1 border-b border-dashed border-slate-300 pb-3 mb-3">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">No. Nota</span>
                <span className="font-bold">{sale.invoice_number}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Tanggal</span>
                <span>{formatDateTime(sale.sale_date)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Pelanggan</span>
                <span className="font-semibold text-right">{sale.customer_name}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Kasir</span>
                <span>{sale.cashier_name || 'Admin'}</span>
              </div>
            </div>

            {/* Line Items */}
            <div className="space-y-2 border-b border-dashed border-slate-300 pb-3 mb-3">
              {items.map((item) => (
                <div key={item.id} className="space-y-0.5">
                  <div className="font-semibold leading-snug">{item.product_name}</div>
                  <div className="flex justify-between text-slate-700 tabular-nums">
                    <span>
                      {item.quantity} {item.unit} x {formatRupiah(item.unit_price)}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="space-y-1 border-b border-dashed border-slate-300 pb-3 mb-3 tabular-nums">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatRupiah(sale.subtotal)}</span>
              </div>
              {Number(sale.discount) > 0 && (
                <div className="flex justify-between text-rose-700">
                  <span>Diskon</span>
                  <span>-{formatRupiah(sale.discount)}</span>
                </div>
              )}
              {Number(sale.shipping_cost) > 0 && (
                <div className="flex justify-between">
                  <span>Ongkos Kirim</span>
                  <span>{formatRupiah(sale.shipping_cost)}</span>
                </div>
              )}
              {Number(sale.tax_amount) > 0 && (
                <div className="flex justify-between">
                  <span>Pajak</span>
                  <span>{formatRupiah(sale.tax_amount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold pt-1 border-t border-slate-200">
                <span>TOTAL</span>
                <span>{formatRupiah(sale.total_amount)}</span>
              </div>
              <div className="flex justify-between">
                <span>Bayar ({sale.payment_method})</span>
                <span>{formatRupiah(sale.paid_amount)}</span>
              </div>
              {Number(sale.change_amount) > 0 && (
                <div className="flex justify-between">
                  <span>Kembalian</span>
                  <span>{formatRupiah(sale.change_amount)}</span>
                </div>
              )}
              {remaining > 0 && (
                <div className="flex justify-between font-bold text-amber-700">
                  <span>Sisa Tagihan</span>
                  <span>{formatRupiah(remaining)}</span>
                </div>
              )}
            </div>

            {/* Status & Footer */}
            <div className="text-center space-y-1.5 pt-1">
              <div className="inline-block rounded border border-slate-400 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                {sale.payment_status === 'paid'
                  ? 'LUNAS'
                  : sale.payment_status === 'partial'
                  ? 'DP / SEBAGIAN'
                  : 'BELUM LUNAS (PIUTANG)'}
              </div>
              {sale.notes && <p className="text-[10px] text-slate-600 italic">Catatan: {sale.notes}</p>}
              <p className="text-[11px] text-slate-600 leading-relaxed pt-1">{footerText}</p>
            </div>
          </div>
        </div>

        <DialogFooter className="no-print">
          <Button type="button" variant="outline" onClick={handleWhatsAppShare} className="gap-1.5">
            <MessageCircle className="h-4 w-4 text-emerald-600" />
            Kirim WhatsApp
          </Button>
          <Button type="button" onClick={handlePrint} className="gap-1.5">
            <Printer className="h-4 w-4" />
            Cetak Nota
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
