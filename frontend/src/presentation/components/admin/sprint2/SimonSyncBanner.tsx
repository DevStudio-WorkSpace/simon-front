'use client';

import React from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { useSimonModuleStore } from '../../../../application/store/simonModuleStore';

/**
 * Avisa al admin cuando un cambio aún no llegó a Supabase. Mientras el cambio esté
 * pendiente no se pierde: queda guardado en el navegador y se reintenta solo.
 */
export function SimonSyncBanner() {
  const syncStatus = useSimonModuleStore((state) => state.syncStatus);
  const syncError = useSimonModuleStore((state) => state.syncError);

  if (syncStatus === 'error') {
    return (
      <div
        role="alert"
        className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-800"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p>
            No se pudo guardar en Supabase. El cambio queda guardado en este navegador y se
            reintenta cada pocos segundos.
          </p>
          {syncError && <p className="mt-1 font-mono font-normal text-red-700">{syncError}</p>}
        </div>
      </div>
    );
  }

  if (syncStatus === 'saving') {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-600">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Guardando en Supabase…
      </div>
    );
  }

  return null;
}
