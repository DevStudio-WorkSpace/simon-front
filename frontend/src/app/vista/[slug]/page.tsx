'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useScreenPlayerStore } from '../../../application/store/screenPlayerStore';
import { SlideRenderer } from '../../../presentation/components/slides/SlideRenderer';
import { ScreenHeader } from '../../../presentation/components/layout/ScreenHeader';
import { VISTAS_PRUEBA } from '../../../lib/vistasPrueba';

/**
 * Vista de prueba con el mismo diseño de la TV: cabecera y área de la vista.
 * Solo lee datos: no rota, no controla la TV principal y no escribe en la base.
 */
export default function VistaPruebaPage() {
  const params = useParams<{ slug: string }>();
  const vista = VISTAS_PRUEBA[params?.slug ?? ''];

  useEffect(() => {
    // Carga los datos de la pantalla de prueba. No hay rotación porque no se monta ScreenContainer.
    void useScreenPlayerStore
      .getState()
      .initialize('TV-SALA-01')
      .then(() => {
        // ?pagina=N muestra la página N de la vista de servicios (solo en esta página de prueba).
        const pagina = Number(new URLSearchParams(window.location.search).get('pagina'));
        if (Number.isInteger(pagina) && pagina >= 1) {
          useScreenPlayerStore.setState({ pageIndex: pagina - 1 });
        }
      });
  }, []);

  if (!vista) {
    return (
      <main className="p-6">
        <p className="text-lg font-bold">Vista no encontrada.</p>
        <p className="mt-2 text-sm">
          Opciones: {Object.keys(VISTAS_PRUEBA).join(', ')}. <Link href="/vista">Ver todas</Link>
        </p>
      </main>
    );
  }

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-white text-slate-900">
      <ScreenHeader title={vista.titulo} viewTipo={vista.tipo} />
      <main className="mx-auto flex min-h-0 w-full max-w-[1920px] flex-1 flex-col overflow-hidden px-3 py-2 sm:px-6 xl:py-3">
        <SlideRenderer viewTipo={vista.tipo} />
      </main>
    </div>
  );
}
