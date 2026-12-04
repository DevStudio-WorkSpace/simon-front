import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';
import type { AnnouncementData } from '../../../domain/models';

interface AnnouncementSlideProps {
  announcements: AnnouncementData[];
}

export function AnnouncementSlide({ announcements }: AnnouncementSlideProps) {
  const active = useMemo(
    () => announcements.filter((announcement) => announcement.active),
    [announcements],
  );
  const { index, remaining } = useScreenPlayerStore(
    useShallow(({ progressPercent, secondsPerSlide }) => {
      if (!active.length) return { index: -1, remaining: 0 };
      const elapsed = Math.min(100, Math.max(0, progressPercent)) / 100;
      const index = Math.min(active.length - 1, Math.floor(elapsed * active.length));
      const remaining = Math.max(
        0,
        Math.ceil(((index + 1) / active.length - elapsed) * secondsPerSlide),
      );
      return { index, remaining };
    }),
  );
  const announcement = active[index];
  if (!announcement) {
    return (
      <p className="m-auto py-6 text-center text-lg text-slate-600">No hay anuncios vigentes.</p>
    );
  }
  return (
    <article className="relative mx-auto flex min-h-0 w-full flex-1 flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-slate-200/90 border-l-[6px] border-l-[#E6007E] bg-white p-6 shadow-sm sm:px-9 sm:py-7 xl:gap-8 xl:px-14 xl:py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#E6007E]/[0.06] blur-3xl"
      />
      <div className="relative flex shrink-0 items-center justify-between gap-4">
        <span className="inline-flex items-center gap-2 rounded-full border border-pink-200/80 bg-pink-50 px-4 py-1 font-bold text-[#E6007E] text-[clamp(0.85rem,1.15vw,1.35rem)]">
          {announcement.timeTag}
        </span>
        <span
          className="grid h-11 w-11 place-items-center rounded-full border border-slate-200 bg-slate-50 font-extrabold tabular-nums text-slate-900 text-[clamp(1.1rem,1.5vw,1.8rem)] xl:h-16 xl:w-16"
          aria-label="Segundos para el siguiente anuncio"
        >
          {remaining}
        </span>
      </div>
      <div className="relative min-h-0 max-w-5xl space-y-3 xl:space-y-5">
        <h2 className="line-clamp-3 max-w-[26ch] break-words font-extrabold leading-[1.12] tracking-tight text-slate-900 text-[clamp(1.9rem,4.1vw,4.5rem)]">
          {announcement.title}
        </h2>
        <p className="line-clamp-4 max-w-[46ch] break-words font-medium leading-snug text-slate-600 text-[clamp(1.1rem,1.95vw,2.2rem)]">
          {announcement.description}
        </p>
      </div>
      <p className="relative shrink-0 truncate border-t border-slate-200/80 pt-3 font-bold text-slate-800 text-[clamp(0.95rem,1.35vw,1.65rem)] xl:pt-5">
        <span className="text-[#E6007E]">Guías:</span> {announcement.responsibleGuides.join(', ')}
      </p>
    </article>
  );
}
