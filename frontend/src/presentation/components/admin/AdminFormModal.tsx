'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle } from 'lucide-react';

interface AdminFormModalProps {
  open: boolean;
  onClose: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}

/**
 * Modal claro montado en document.body vía portal para cubrir toda la ventana
 * (evita quedar atrapado en ancestros con backdrop-filter o transform).
 * Al hacer clic fuera (o pulsar Escape) pregunta si cerrar o seguir editando.
 */
export function AdminFormModal({
  open,
  onClose,
  maxWidthClass = 'max-w-2xl',
  children,
}: AdminFormModalProps) {
  const [confirmClose, setConfirmClose] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      setConfirmClose(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setConfirmClose(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          setConfirmClose(true);
        }
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm sm:p-6"
    >
      <div
        className={`relative w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200/90`}
      >
        {children}

        {/* Confirmación al hacer clic fuera o presionar Escape */}
        {confirmClose && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
            <div className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">¿Cerrar el formulario?</h4>
                  <p className="mt-1 text-xs text-slate-600">
                    Si cerrás ahora se perderán los cambios que no hayas guardado.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmClose(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100"
                >
                  Seguir editando
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmClose(false);
                    onClose();
                  }}
                  className="rounded-xl bg-[#E6007E] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#C9006E]"
                >
                  Sí, cerrar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
