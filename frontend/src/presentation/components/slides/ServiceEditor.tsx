'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Trash2, X } from 'lucide-react';
import type {
  ServiceItem,
  ServiceModality,
  ServicePriority,
  ServiceState,
} from '../../../domain/models';
import { todayKey } from '../../../lib/serviceDays';
import { formatTimeInput24h } from '../../../infrastructure/mocks/sprint2/attendanceEngine';
import { SimonDatePicker } from '../admin/sprint2/SimonDatePicker';
import { useSimonModuleStore } from '../../../application/store/simonModuleStore';
import { isSupabaseConfigured } from '../../../infrastructure/supabase/client';
import {
  fetchRptechCatalogs,
  searchRptechClients,
} from '../../../infrastructure/supabase/rptechScreenApi';

function splitClientAndCity(raw: string): { client: string; city: string } {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(.+?)\s*\(([^()]+)\)$/);
  if (match) {
    return { client: match[1].trim(), city: match[2].trim() };
  }
  return { client: trimmed, city: '' };
}

const priorityOptions: Record<'critica' | 'alta' | 'media' | 'programada', string> = {
  critica: 'Crítica',
  alta: 'Alta',
  media: 'Media',
  programada: 'Programada',
};

function normalizePriorityOption(p: ServicePriority): 'critica' | 'alta' | 'media' | 'programada' {
  if (p === 'critica' || p === 'alta' || p === 'media' || p === 'programada') return p;
  if (p === 'urgente') return 'alta';
  return 'programada';
}
const modalityOptions: Record<ServiceModality, string> = {
  visita: 'Visita',
  remoto: 'Remoto',
  taller: 'Taller',
};

// Opciones fijas del admin. Se guardan como texto en services.service_description y services.machine_model.
const SERVICIO_OPTIONS = ['Diag.', 'Mant.', 'Capac.', 'Perfil.', 'Repar.', 'Inst.', 'Activ.'];
const EQUIPO_OPTIONS = [
  'IMP SUBLIM.',
  'DTF',
  'DTF-UV',
  'C- PLANA',
  'CALANDRA',
  'LASER TEX.',
  'IMP SOLVENT',
  'HORNO',
];

// Un valor viejo (texto libre) se conserva como opción para no perderlo al editar.
function withCurrent(options: string[], current: string): string[] {
  return current && !options.includes(current) ? [current, ...options] : options;
}

type FieldKey =
  'clientName' | 'machineModel' | 'time' | 'technicianName' | 'serviceDescription';

interface ServiceEditorProps {
  service: ServiceItem;
  creating?: boolean;
  states: Record<ServiceState, { label: string }>;
  onCancel: () => void;
  onDelete?: () => void;
  onSave: (service: ServiceItem) => void | Promise<void>;
}

export function ServiceEditor({
  service,
  creating = false,
  states,
  onCancel,
  onDelete,
  onSave,
}: ServiceEditorProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const keepButtonRef = useRef<HTMLButtonElement>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<{ field?: FieldKey; message: string } | null>(null);

  const today = todayKey();
  const parsedClient = splitClientAndCity(
    service.clientName === 'No asignado' ? '' : service.clientName,
  );
  const initialTech =
    service.technicianName === 'No asignado' || service.technicianName === 'Sin asignar'
      ? ''
      : service.technicianName;
  const initialServiceDesc =
    service.serviceDescription === 'No asignado' ? '' : service.serviceDescription;
  const initialEquipment = service.machineModel === 'No asignado' ? '' : service.machineModel;

  const [draft, setDraft] = useState({
    priority: normalizePriorityOption(service.priority),
    time: service.time ?? '',
    technicianName: initialTech,
    clientName: parsedClient.client,
    clientCity: parsedClient.city,
    serviceDescription: initialServiceDesc,
    machineModel: initialEquipment,
    state: service.state,
    modality: service.modality,
    serviceDate:
      service.serviceDate === undefined
        ? today
        : service.serviceDate === ''
          ? ''
          : service.serviceDate,
  });

  const [serviceOptions, setServiceOptions] = useState<string[]>(SERVICIO_OPTIONS);
  const [equipmentOptions, setEquipmentOptions] = useState<string[]>(EQUIPO_OPTIONS);
  const [cityOptions, setCityOptions] = useState<string[]>([]);
  const [clientSuggestions, setClientSuggestions] = useState<string[]>([]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    fetchRptechCatalogs()
      .then((catalogs) => {
        if (cancelled) return;
        if (catalogs.tiposServicio.length > 0) {
          setServiceOptions(catalogs.tiposServicio.map((t) => t.nombre));
        }
        if (catalogs.lineasMaquina.length > 0) {
          setEquipmentOptions(catalogs.lineasMaquina.map((l) => l.nombre));
        }
        if (catalogs.ciudades.length > 0) {
          setCityOptions(catalogs.ciudades.map((c) => c.nombre));
        }
      })
      .catch(() => {
        // Mantiene opciones por defecto si falla la carga de catálogos.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      searchRptechClients(draft.clientName)
        .then((rows) => {
          if (!cancelled) setClientSuggestions(rows.map((r) => r.nombre));
        })
        .catch(() => {
          if (!cancelled) setClientSuggestions([]);
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [draft.clientName]);

  const inputs = useRef<Partial<Record<FieldKey, HTMLInputElement | HTMLSelectElement>>>({});

  const stateOptions = Object.fromEntries(
    (Object.keys(states) as ServiceState[]).map((key) => [key, states[key].label]),
  ) as Record<ServiceState, string>;

  const personas = useSimonModuleStore((s) => s.dataset.personas);
  const technicianOptions = useMemo(
    () =>
      personas
        .filter((p) => p.estado === 'activa' && p.equipo_tecnico)
        .map((p) => p.nombre_mostrar)
        .sort((a, b) => a.localeCompare(b, 'es')),
    [personas],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement;
    const owner = dialog.parentElement;
    const { scrollX, scrollY } = window;
    dialog.showModal();
    inputs.current.clientName?.focus();

    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true });
      } else {
        const next =
          owner?.querySelector<HTMLButtonElement>('[data-service-row-editor]') ??
          owner?.querySelector<HTMLButtonElement>('[data-service-action]');
        next?.focus({ preventScroll: true });
      }
      window.scrollTo(scrollX, scrollY);
    };
  }, []);

  useEffect(() => {
    if (confirmDelete) keepButtonRef.current?.focus();
  }, [confirmDelete]);

  const focusStyle = 'outline-none focus:border-[#E6007E] focus:ring-2 focus:ring-[#E6007E]/25';

  function reject(field: FieldKey, message: string) {
    setError({ field, message });
    inputs.current[field]?.focus();
  }

  async function save() {
    if (saving) return;
    const client = draft.clientName.trim();
    const equipment = draft.machineModel.trim();
    const servicio = draft.serviceDescription.trim();

    if (!client) return reject('clientName', 'El campo Cliente es obligatorio.');
    if (!servicio) return reject('serviceDescription', 'El campo Servicio es obligatorio.');
    if (!equipment) return reject('machineModel', 'El campo Equipo es obligatorio.');

    const rawTime = draft.time.trim();
    let normalizedTime = '';
    if (rawTime) {
      const formatted = formatTimeInput24h(rawTime);
      if (!formatted) return reject('time', 'Escribe una hora válida en formato 24h (ej. 09:30).');
      normalizedTime = formatted;
    }

    const tech = draft.technicianName.trim();
    const baseState: ServiceState = creating ? 'programado' : draft.state;
    const resolvedState: ServiceState =
      !tech && baseState === 'programado' ? 'sin_tecnico' : baseState;

    setSaving(true);
    setError(null);
    try {
      await onSave({
        ...service,
        priority: draft.priority,
        time: normalizedTime,
        technicianName: tech || 'Sin asignar',
        clientName: draft.clientCity.trim() ? `${client} (${draft.clientCity.trim()})` : client,
        modality: draft.modality,
        serviceDate: draft.serviceDate,
        serviceDescription: servicio,
        machineModel: equipment,
        state: resolvedState,
        waitReason: resolvedState === service.state ? service.waitReason : undefined,
      });
    } catch (err) {
      setError({
        message: err instanceof Error ? err.message : 'No se pudo guardar el servicio.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      data-service-editor
      aria-labelledby="service-editor-title"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      className="fixed bottom-auto left-1/2 right-auto top-1/2 m-0 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-visible rounded-2xl bg-white p-4 text-slate-900 shadow-2xl backdrop:bg-slate-950/50 xl:max-w-3xl xl:p-6"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!confirmDelete) void save();
        }}
      >
        <header className="mb-3 flex items-start justify-between gap-4">
          <div>
            <h2
              id="service-editor-title"
              className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xl font-extrabold xl:text-2xl"
            >
              {confirmDelete
                ? 'Eliminar servicio'
                : creating
                  ? 'Nuevo servicio'
                  : 'Editar servicio'}{' '}
              <span className="rounded-lg bg-blue-50 px-2.5 py-0.5 text-2xl font-extrabold tabular-nums text-blue-800 xl:text-3xl">
                {service.orderNumber}
              </span>
            </h2>
            {creating && (
              <p className="text-xs font-semibold text-blue-800">
                Campos obligatorios: Cliente, Servicio y Equipo (*)
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar edición"
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 ${focusStyle}`}
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </header>

        {confirmDelete ? (
          <div className="mt-5 flex gap-3">
            <button
              ref={keepButtonRef}
              type="button"
              onClick={() => {
                flushSync(() => setConfirmDelete(false));
                deleteButtonRef.current?.focus();
              }}
              className={`flex-1 rounded-lg bg-slate-100 px-3 py-2 text-sm font-bold ${focusStyle}`}
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={onDelete}
              className={`flex-1 rounded-lg bg-red-700 px-3 py-2 text-sm font-bold text-white ${focusStyle}`}
            >
              Confirmar eliminación
            </button>
          </div>
        ) : (
          <>
            <fieldset
              aria-label="Datos del servicio"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              {/* Cliente * */}
              <label className="block min-w-0 text-xs font-bold text-slate-700">
                Cliente <span className="text-[#E6007E]">*</span>
                <input
                  ref={(el) => {
                    if (el) inputs.current.clientName = el;
                  }}
                  type="text"
                  name="clientName"
                  list="rptech-service-clients"
                  placeholder="Ej. Dávila"
                  maxLength={120}
                  value={draft.clientName}
                  onChange={(e) => {
                    setDraft((c) => ({ ...c, clientName: e.target.value }));
                    if (error?.field === 'clientName') setError(null);
                  }}
                  className={`mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold ${focusStyle}`}
                />
                <datalist id="rptech-service-clients">
                  {clientSuggestions.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </label>

              {/* Ciudad (catálogo `ciudades` de RP-TECH) */}
              <label className="block min-w-0 text-xs font-bold text-slate-700">
                Ciudad <span className="font-normal text-slate-400">(opcional)</span>
                <select
                  name="clientCity"
                  value={draft.clientCity}
                  onChange={(e) => setDraft((c) => ({ ...c, clientCity: e.target.value }))}
                  className={`mt-1 block w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold ${focusStyle}`}
                >
                  <option value="">Sin especificar</option>
                  {withCurrent(cityOptions, draft.clientCity).map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </label>

              {/* Servicio * (obligatorio) */}
              <label className="block min-w-0 text-xs font-bold text-slate-700">
                Servicio <span className="text-[#E6007E]">*</span>
                <select
                  ref={(el) => {
                    if (el) inputs.current.serviceDescription = el;
                  }}
                  name="serviceDescription"
                  value={draft.serviceDescription}
                  onChange={(e) => {
                    setDraft((c) => ({ ...c, serviceDescription: e.target.value }));
                    if (error?.field === 'serviceDescription') setError(null);
                  }}
                  className={`mt-1 block w-full cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium ${focusStyle}`}
                >
                  <option value="">Seleccionar servicio</option>
                  {withCurrent(serviceOptions, draft.serviceDescription).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>

              {/* Equipo * (antes Máquina) */}
              <label className="block min-w-0 text-xs font-bold text-slate-700">
                Equipo <span className="text-[#E6007E]">*</span>
                <select
                  ref={(el) => {
                    if (el) inputs.current.machineModel = el;
                  }}
                  name="machineModel"
                  value={draft.machineModel}
                  onChange={(e) => {
                    setDraft((c) => ({ ...c, machineModel: e.target.value }));
                    if (error?.field === 'machineModel') setError(null);
                  }}
                  className={`mt-1 block w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold ${focusStyle}`}
                >
                  <option value="">Seleccionar equipo</option>
                  {withCurrent(equipmentOptions, draft.machineModel).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>

              {/* Técnico (opcional -> Sin asignar) */}
              <label className="block min-w-0 text-xs font-bold text-slate-700">
                Técnico <span className="font-normal text-slate-400">(vacío = Sin asignar)</span>
                <select
                  ref={(el) => {
                    if (el) inputs.current.technicianName = el;
                  }}
                  name="technicianName"
                  value={draft.technicianName}
                  onChange={(e) => setDraft((c) => ({ ...c, technicianName: e.target.value }))}
                  className={`mt-1 block w-full cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium ${focusStyle}`}
                >
                  <option value="">Sin asignar</option>
                  {withCurrent(technicianOptions, draft.technicianName).map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>

              {/* Hora (opcional -> Por confirmar) */}
              <label className="block min-w-0 text-xs font-bold text-slate-700">
                Hora 24h <span className="font-normal text-slate-400">(vacío = Por confirmar)</span>
                <input
                  ref={(el) => {
                    if (el) inputs.current.time = el;
                  }}
                  type="text"
                  name="time"
                  placeholder="Por confirmar (ej. 09:30)"
                  maxLength={5}
                  value={draft.time}
                  onChange={(e) => {
                    setDraft((c) => ({ ...c, time: e.target.value }));
                    if (error?.field === 'time') setError(null);
                  }}
                  onBlur={(e) => {
                    const fmt = formatTimeInput24h(e.target.value);
                    if (fmt) setDraft((c) => ({ ...c, time: fmt }));
                  }}
                  className={`mt-1 block w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm font-semibold ${focusStyle}`}
                />
              </label>

              {/* Prioridad */}
              <label className="block min-w-0 text-xs font-bold text-slate-700">
                Prioridad
                <select
                  name="priority"
                  value={draft.priority}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      priority: normalizePriorityOption(e.target.value as ServicePriority),
                    }))
                  }
                  className={`mt-1 block w-full cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium ${focusStyle}`}
                >
                  {Object.entries(priorityOptions).map(([val, lbl]) => (
                    <option key={val} value={val}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </label>

              {/* Estado (solo disponible al editar) */}
              {!creating && (
                <label className="block min-w-0 text-xs font-bold text-slate-700">
                  Estado
                  <select
                    name="state"
                    value={draft.state}
                    onChange={(e) =>
                      setDraft((c) => ({ ...c, state: e.target.value as ServiceState }))
                    }
                    className={`mt-1 block w-full cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium ${focusStyle}`}
                  >
                    {Object.entries(stateOptions).map(([val, lbl]) => (
                      <option key={val} value={val}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {/* Tipo de cliente */}
              <label className="block min-w-0 text-xs font-bold text-slate-700">
                Modalidad
                <select
                  name="modality"
                  value={draft.modality}
                  onChange={(e) =>
                    setDraft((c) => ({ ...c, modality: e.target.value as ServiceModality }))
                  }
                  className={`mt-1 block w-full cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium ${focusStyle}`}
                >
                  {Object.entries(modalityOptions).map(([val, lbl]) => (
                    <option key={val} value={val}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </label>

              {/* Fecha (Calendario >= hoy + checkbox Sin fecha / Por agendar) */}
              <div className="block min-w-0 text-xs font-bold text-slate-700">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span>Fecha</span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                    <input
                      type="checkbox"
                      checked={!draft.serviceDate}
                      onChange={(e) =>
                        setDraft((c) => ({
                          ...c,
                          serviceDate: e.target.checked ? '' : today,
                        }))
                      }
                      className="h-3.5 w-3.5 accent-[#E6007E]"
                    />
                    <span>Sin fecha (Por agendar)</span>
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <SimonDatePicker
                    value={draft.serviceDate}
                    minDate={today}
                    disabled={!draft.serviceDate}
                    allowEmpty={true}
                    emptyLabel="Por agendar (sin fecha)"
                    onChange={(nextISO) => setDraft((c) => ({ ...c, serviceDate: nextISO }))}
                  />
                </div>
              </div>
            </fieldset>

            {error && (
              <p
                id="service-edit-error"
                role="alert"
                className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700"
              >
                {error.message}
              </p>
            )}

            <div className="mt-4 flex gap-3">
              {!creating && onDelete && (
                <button
                  ref={deleteButtonRef}
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-sm font-bold text-red-800 ${focusStyle}`}
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                  Eliminar
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className={`flex-1 rounded-lg bg-[#E6007E] px-4 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-[#C9006E] disabled:opacity-60 ${focusStyle}`}
              >
                {saving ? 'Guardando...' : 'Guardar servicio'}
              </button>
            </div>
          </>
        )}
      </form>
    </dialog>
  );
}
