import React from 'react';
import Link from 'next/link';
import { VISTAS_PRUEBA } from '../../lib/vistasPrueba';

/** Índice de las vistas de prueba, una URL por vista. */
export default function VistasIndexPage() {
  return (
    <main className="mx-auto w-full max-w-xl space-y-4 p-6">
      <h1 className="text-2xl font-extrabold">Vistas de prueba</h1>
      <p className="text-sm text-slate-600">
        Cada enlace abre una vista como se ve en la TV, sin tocar la pantalla principal.
      </p>
      <ul className="space-y-2">
        {Object.entries(VISTAS_PRUEBA).map(([slug, vista]) => (
          <li key={slug}>
            <Link
              href={`/vista/${slug}`}
              target="_blank"
              className="block rounded-lg border border-slate-200 px-4 py-3 font-semibold hover:bg-slate-50"
            >
              {vista.titulo}
              <span className="ml-2 text-xs font-normal text-slate-500">/vista/{slug}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
