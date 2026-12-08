'use client';

import React, { useMemo } from 'react';
import { Calendar, Megaphone } from 'lucide-react';
import type { AnnouncementData } from '../../../domain/models';
import { limaTodayKey } from '../../../infrastructure/mocks/sprint2/attendanceEngine';

const MONTHS_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

function formatTodayLabel(): string {
  const [y, m, d] = limaTodayKey().split('-');
  const mon = MONTHS_SHORT[Math.max(0, Math.min(11, Number(m) - 1))];
  return `${d} ${mon} ${y}`;
}

interface AnnouncementSlideProps {
  announcements: AnnouncementData[];
}

export function AnnouncementSlide({ announcements }: AnnouncementSlideProps) {
  const active = useMemo(
    () => announcements.filter((announcement) => announcement.active),
    [announcements],
  );
  const todayLabel = formatTodayLabel();

  if (active.length === 0) {
    return (
      <section className="flex min-h-0 w-full flex-1 flex-col items-center justify-center p-8 text-center">
        <p className="text-lg font-semibold text-slate-500 xl:text-2xl">
          No hay anuncios vigentes para hoy ({todayLabel}).
        </p>
      </section>
    );
  }

  const isSingle = active.length === 1;
  const gridClass =
    active.length === 1
      ? 'grid-cols-1'
      : active.length === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : active.length === 3
          ? 'grid-cols-1 md:grid-cols-3'
          : active.length === 4
            ? 'grid-cols-1 md:grid-cols-2'
            : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3';

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col justify-between gap-3">
      <div className={`grid min-h-0 flex-1 gap-3 overflow-y-auto xl:gap-4 ${gridClass}`}>
        {active.map((announcement, idx) => (
          <article
            key={announcement.id}
            className={`flex min-h-0 flex-col justify-between gap-4 rounded-r-2xl border-l-4 border-blue-600 bg-blue-50/90 ${
              isSingle ? 'p-6 sm:p-8 xl:p-12' : 'p-4 sm:p-6 xl:p-7'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-blue-700">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3.5 py-1 text-xs font-semibold xl:px-4 xl:py-1.5 xl:text-lg">
                <Megaphone className="h-3.5 w-3.5 xl:h-4 xl:w-4" />
                {announcement.timeTag || `Hoy · ${todayLabel}`}
              </span>
              {active.length > 1 && (
                <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-blue-800 xl:text-base">
                  {idx + 1}/{active.length}
                </span>
              )}
            </div>

            <div className="space-y-3 xl:space-y-5">
              <h2
                className={
                  isSingle
                    ? 'max-w-[32ch] text-balance break-words text-3xl font-extrabold leading-snug text-slate-900 md:text-5xl xl:text-6xl'
                    : 'text-balance break-words text-xl font-extrabold leading-snug text-slate-900 md:text-2xl xl:text-4xl'
                }
              >
                {announcement.title}
              </h2>
              {announcement.description && (
                <p
                  className={
                    isSingle
                      ? 'max-w-[68ch] break-words text-base leading-relaxed text-slate-600 md:text-xl xl:text-3xl'
                      : 'break-words text-sm leading-relaxed text-slate-600 md:text-base xl:text-xl'
                  }
                >
                  {announcement.description}
                </p>
              )}
            </div>

            <p
              className={`border-t border-blue-100 pt-3 font-bold text-blue-700 ${
                isSingle ? 'text-sm md:text-lg xl:text-2xl' : 'text-xs md:text-sm xl:text-lg'
              }`}
            >
              {announcement.responsibleGuides.length > 0
                ? `Guías: ${announcement.responsibleGuides.join(', ')}`
                : `Hoy · ${todayLabel}`}
            </p>
          </article>
        ))}
      </div>

      {/* Footer anchored at bottom */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-2 pt-2 text-xs font-semibold text-slate-600 xl:text-base">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-4 w-4 text-[#E6007E]" />
          <span>Hoy · {todayLabel}</span>
        </span>
        <span className="tabular-nums text-slate-700">
          {active.length === 1 ? '1 anuncio activo' : `${active.length} anuncios activos`}
        </span>
      </div>
    </section>
  );
}
