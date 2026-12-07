'use client';

import React, { useState } from 'react';
import { formatRupiah, formatShortDate } from '@/lib/utils';

export function CashflowChart({ data = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground">
        Belum ada data arus kas pada periode ini.
      </div>
    );
  }

  const maxVal = Math.max(
    100000,
    ...data.map((d) => Math.max(Number(d.income || 0), Number(d.expense || 0)))
  );

  const ticks = [1, 0.75, 0.5, 0.25, 0];

  return (
    <div className="space-y-3">
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            <span className="text-muted-foreground font-medium">Pemasukan</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
            <span className="text-muted-foreground font-medium">Pengeluaran</span>
          </div>
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="rounded-lg bg-muted/80 px-2.5 py-1 text-xs font-medium tabular-nums">
            <span className="text-muted-foreground mr-2">
              {formatShortDate(data[hoveredIdx].date)}:
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 mr-2">
              +{formatRupiah(data[hoveredIdx].income)}
            </span>
            <span className="text-rose-600 dark:text-rose-400">
              -{formatRupiah(data[hoveredIdx].expense)}
            </span>
          </div>
        )}
      </div>

      {/* Pure HTML + Tailwind Chart */}
      <div className="relative flex gap-2">
        {/* Y-Axis Scale */}
        <div className="hidden sm:flex flex-col justify-between h-52 pb-6 text-[10px] text-muted-foreground tabular-nums text-right pr-1 select-none min-w-[66px]">
          {ticks.map((t) => {
            const val = Math.round(maxVal * t);
            const label =
              val >= 1_000_000
                ? `${(val / 1_000_000).toFixed(1)}jt`
                : val >= 1_000
                ? `${Math.round(val / 1_000)}rb`
                : '0';
            return <span key={t}>{label}</span>;
          })}
        </div>

        {/* Horizontal Scrollable Bars Area */}
        <div className="flex-1 overflow-x-auto pb-2">
          <div
            className="relative h-52 min-w-[520px] flex items-end justify-between gap-2 px-2 pb-6"
            style={{ minWidth: `${Math.max(520, data.length * 42)}px` }}
          >
            {/* Horizontal grid lines */}
            <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
              {ticks.map((t) => (
                <div key={t} className="w-full border-b border-dashed border-border/70" />
              ))}
            </div>

            {data.map((item, idx) => {
              const inc = Number(item.income || 0);
              const exp = Number(item.expense || 0);
              const incH = Math.max(inc > 0 ? 4 : 0, Math.round((inc / maxVal) * 100));
              const expH = Math.max(exp > 0 ? 4 : 0, Math.round((exp / maxVal) * 100));
              const isActive = hoveredIdx === idx;

              return (
                <div
                  key={item.date}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => setHoveredIdx(isActive ? null : idx)}
                  className="group relative flex-1 h-full flex flex-col justify-end items-center cursor-pointer"
                >
                  {/* Floating Tooltip */}
                  {isActive && (
                    <div className="absolute -top-2 z-20 -translate-y-full whitespace-nowrap rounded-xl border bg-popover px-3 py-2 text-xs shadow-lg pointer-events-none">
                      <p className="font-semibold text-foreground mb-1">
                        {formatShortDate(item.date)}
                      </p>
                      <p className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                        Masuk: {formatRupiah(inc)}
                      </p>
                      <p className="text-rose-600 dark:text-rose-400 tabular-nums">
                        Keluar: {formatRupiah(exp)}
                      </p>
                      <p className="mt-1 border-t pt-1 font-medium tabular-nums">
                        Net: {formatRupiah(inc - exp)}
                      </p>
                    </div>
                  )}

                  {/* Bars Pair */}
                  <div
                    className={`w-full max-w-[30px] h-[calc(100%-24px)] flex items-end justify-center gap-1 rounded-t-md transition-colors px-0.5 ${
                      isActive ? 'bg-muted/60' : ''
                    }`}
                  >
                    <div
                      style={{ height: `${incH}%` }}
                      className="w-1/2 min-w-[6px] rounded-t-md bg-gradient-to-t from-emerald-600 to-emerald-400 transition-all duration-300 group-hover:brightness-110"
                    />
                    <div
                      style={{ height: `${expH}%` }}
                      className="w-1/2 min-w-[6px] rounded-t-md bg-gradient-to-t from-rose-600 to-rose-400 transition-all duration-300 group-hover:brightness-110"
                    />
                  </div>

                  {/* X-axis label */}
                  <span className="absolute bottom-0 text-[10px] text-muted-foreground tabular-nums whitespace-nowrap">
                    {formatShortDate(item.date)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
