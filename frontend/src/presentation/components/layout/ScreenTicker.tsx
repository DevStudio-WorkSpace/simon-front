'use client';

import React from 'react';
import { ScreenTickerItem } from '../../../domain/models';

interface ScreenTickerProps {
  items: ScreenTickerItem[];
}

const typeBadgeStyle: Record<string, string> = {
  urgente: 'bg-red-500/20 text-red-300 ring-1 ring-red-400/40',
  alerta: 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40',
  anuncio: 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40',
  por_mejorar: 'bg-orange-500/20 text-orange-200 ring-1 ring-orange-400/40',
  logro: 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40',
};

const typeLabelMap: Record<string, string> = {
  urgente: 'Urgente',
  alerta: 'Alerta',
  anuncio: 'Anuncio',
  por_mejorar: 'Por mejorar',
  logro: 'Logro',
};

export const ScreenTicker: React.FC<ScreenTickerProps> = ({ items }) => {
  // We duplicate the list so the ticker can loop smoothly
  const ordered = [...items].sort(
    (a, b) => Number(b.type === 'urgente') - Number(a.type === 'urgente'),
  );
  if (!ordered.length) return null;

  const loopedItems = [...ordered, ...ordered];
  // Duración proporcional al contenido para mantener una velocidad de lectura cómoda en TV.
  const totalChars = ordered.reduce((sum, item) => sum + item.text.length, 0);
  const durationSeconds = Math.max(
    28,
    Math.min(90, Math.round(totalChars * 0.22 + ordered.length * 4)),
  );

  return (
    <footer className="z-20 flex w-full shrink-0 items-center overflow-hidden border-t border-slate-800 bg-slate-900 text-white shadow-[0_-2px_10px_rgba(15,23,42,0.12)]">
      {/* Fixed broadcast label */}
      <div className="relative z-10 flex shrink-0 items-center gap-2 bg-[#E6007E] px-4 py-2.5 xl:px-6 xl:py-3">
        <span className="h-2 w-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
        <span className="font-extrabold uppercase tracking-wider text-white text-[clamp(0.75rem,0.95vw,1.1rem)]">
          Avisos
        </span>
      </div>

      {/* Scrolling ticker track with soft fade edges */}
      <div className="relative flex min-w-0 flex-1 items-center overflow-hidden py-2 xl:py-2.5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-slate-900 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-slate-900 to-transparent"
        />
        <div
          className="animate-ticker flex items-center gap-12 pl-6"
          style={{ animationDuration: `${durationSeconds}s` }}
        >
          {loopedItems.map((item, index) => {
            const badgeStyle =
              typeBadgeStyle[item.type] || 'bg-slate-700/80 text-slate-200 ring-1 ring-slate-600';
            const label = typeLabelMap[item.type] || item.type;

            return (
              <div key={`${item.id}-${index}`} className="flex shrink-0 items-center gap-3">
                <span
                  className={`inline-flex items-center rounded-md px-2.5 py-0.5 font-bold uppercase tracking-wide text-[clamp(0.7rem,0.85vw,1rem)] ${badgeStyle}`}
                >
                  {label}
                </span>
                <span className="font-semibold text-slate-100 text-[clamp(0.95rem,1.3vw,1.55rem)]">
                  {item.text}
                </span>
                <span className="mx-1 text-slate-600">•</span>
              </div>
            );
          })}
        </div>
      </div>
    </footer>
  );
};
