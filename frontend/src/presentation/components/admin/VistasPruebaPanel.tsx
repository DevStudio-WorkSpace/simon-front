'use client';

import React, { useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { useSimonModuleStore } from '../../../application/store/simonModuleStore';
import { DEFAULT_PREVIEW_URL } from '../../../infrastructure/mocks/sprint2/fixtures';

/** Vista previa embebida de las pantallas dentro del panel de administración. */
export function VistasPruebaPanel() {
  const configuredUrl = useSimonModuleStore((s) => s.dataset.configuracion.url_vista_previa);
  const previewUrl = configuredUrl?.trim() || DEFAULT_PREVIEW_URL;
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <div className="glass-panel neumorph-shadow space-y-3 rounded-2xl border border-slate-200 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg font-black text-slate-900">Vistas de prueba</h2>
          <p className="truncate font-mono text-xs text-slate-500">{previewUrl}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Recargar
          </button>
          <a
            href={previewUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Abrir aparte
          </a>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <iframe
          key={`${previewUrl}-${reloadKey}`}
          name="marco"
          title="Vista previa de SIMON"
          src={previewUrl}
          className="h-[78vh] min-h-[600px] w-full border-0"
          allowFullScreen
        />
      </div>
    </div>
  );
}
