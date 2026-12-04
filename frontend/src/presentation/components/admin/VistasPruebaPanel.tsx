'use client';

import React from 'react';
import { ExternalLink } from 'lucide-react';
import { VISTAS_PRUEBA } from '../../../lib/vistasPrueba';

/** Panel de desarrollo: enlaces a cada vista de prueba, sin tocar la TV principal. */
export function VistasPruebaPanel() {
  return (
    <div className="glass-panel neumorph-shadow space-y-4 rounded-2xl border border-slate-200 p-6">
      <div>
        <h2 className="text-xl font-black text-slate-900">Vistas de prueba</h2>
        <p className="text-sm text-slate-500">
          Cada enlace muestra una sola vista para revisarla. No controla la TV principal y no rota.
        </p>
      </div>
      <ul className="space-y-2">
        {Object.entries(VISTAS_PRUEBA).map(([slug, vista]) => (
          <li
            key={slug}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
          >
            <div className="min-w-0">
              <p className="font-bold text-slate-900">{vista.titulo}</p>
              <p className="font-mono text-xs text-slate-500">/vista/{slug}</p>
            </div>
            <a
              href={`/vista/${slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Abrir
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
