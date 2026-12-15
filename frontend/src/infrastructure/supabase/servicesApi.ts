import type {
  ServiceItem,
  ServiceModality,
  ServicePriority,
  ServiceState,
  ServicesData,
} from '../../domain/models';
import type { SimonAtencionModalidad, SimonServicioManual } from '../../domain/models/sprint2';
import { mockServices, mockServicesMetrics } from '../mocks/services.mock';
import { getSupabase, isSupabaseConfigured } from './client';
import { deleteServicioManualRow, upsertServicioManualRow } from './simonApi';
import { dayGroupOf, todayKey } from '../../lib/serviceDays';
import { splitClientCity } from '../mocks/sprint2/attendanceEngine';

const LOCAL_SERVICES_KEY = 'simon-local-services';
const LOCAL_FOLLOWUP_KEY = 'simon-local-services-followup';

let memoryServices: ServiceItem[] | null = null;
let memoryFollowup: number | null = null;

function readLocalServices(): ServiceItem[] {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(LOCAL_SERVICES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) return parsed as ServiceItem[];
      }
    } catch {
      // Fallback a memoria / mock si localStorage no está disponible.
    }
  }
  if (memoryServices) return memoryServices;
  return mockServices.map((item) => ({ ...item }));
}

function writeLocalServices(items: ServiceItem[]): void {
  memoryServices = items;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_SERVICES_KEY, JSON.stringify(items));
  } catch {
    // Sin localStorage los cambios siguen en memoria.
  }
}

function readLocalFollowup(): number {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(LOCAL_FOLLOWUP_KEY);
      if (raw !== null) {
        const parsed = Number.parseInt(raw, 10);
        if (Number.isFinite(parsed) && parsed >= 0) return parsed;
      }
    } catch {
      // Fallback a memoria / mock.
    }
  }
  return memoryFollowup ?? mockServicesMetrics.pendingFollowupCount;
}

function writeLocalFollowup(count: number): void {
  memoryFollowup = count;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_FOLLOWUP_KEY, String(count));
  } catch {
    // Sin localStorage el contador sigue en memoria.
  }
}

type Row = Record<string, unknown>;

function firstRel<T extends Row>(val: unknown): T | null {
  if (!val) return null;
  if (Array.isArray(val)) return (val[0] as T | undefined) ?? null;
  return val as T;
}

function modalityFromRptech(
  mod: { nombre?: string | null; remota?: boolean | null } | null,
): ServiceModality {
  if (!mod) return 'visita';
  if (mod.remota) return 'remoto';
  const norm = (mod.nombre ?? '').toLowerCase();
  if (norm.includes('remot')) return 'remoto';
  if (norm.includes('taller') || norm.includes('local') || norm.includes('oficina')) return 'taller';
  return 'visita';
}

function stateFromRptech(
  estado: string,
  hasTech: boolean,
  motivoNombre?: string | null,
): ServiceState {
  if (estado === 'en_espera') {
    const normMotivo = (motivoNombre ?? '').toLowerCase();
    if (normMotivo.includes('cotiz')) return 'cotizar';
    return 'espera_repuesto';
  }
  if (estado === 'atendiendo') return 'atendiendo';
  if (estado === 'terminado') return 'terminado';
  if (!hasTech) return 'sin_tecnico';
  return 'programado';
}

function stateToRptech(state: ServiceState): SimonServicioManual['estado'] {
  if (state === 'atendiendo') return 'atendiendo';
  if (state === 'espera_repuesto') return 'en_espera';
  if (state === 'terminado') return 'terminado';
  return 'programado';
}

function modalityToRptech(modality: ServiceModality): SimonAtencionModalidad {
  if (modality === 'remoto') return 'remoto';
  if (modality === 'taller') return 'local';
  return 'visita';
}

/** Lista los servicios manuales desde `simon_servicios_manuales` de RP-TECH. */
export async function listServices(): Promise<ServiceItem[]> {
  if (!isSupabaseConfigured) {
    return readLocalServices().sort((a, b) => a.orderNumber.localeCompare(b.orderNumber));
  }

  const db = getSupabase();
  const [srvRes, peopleRes] = await Promise.all([
    db
      .from('simon_servicios_manuales')
      .select(
        'id, fecha, hora, cliente_id, cliente_texto, ciudad_id, tipo_servicio_id, linea_id, modalidad_id, tecnico_id, prioridad, estado, motivo_espera_id, posventa_pendiente, creado_en, clientes(razon_social), ciudades(nombre), tipos_servicio(nombre), lineas_maquina(nombre), modalidades(nombre, remota), motivos_espera(nombre)',
      )
      .order('creado_en', { ascending: true }),
    db.from('asistencia_personas').select('id, nombre_mostrar, nombre_corto'),
  ]);

  if (srvRes.error) throw new Error(srvRes.error.message);

  const techById = new Map<string, string>();
  for (const p of (peopleRes.data ?? []) as Array<{
    id: string;
    nombre_mostrar: string;
    nombre_corto: string | null;
  }>) {
    techById.set(p.id, p.nombre_mostrar || p.nombre_corto || '');
  }

  return ((srvRes.data ?? []) as Row[]).map((r, idx) => {
    const cli = firstRel<{ razon_social?: string }>(r.clientes);
    const ciudad = firstRel<{ nombre?: string }>(r.ciudades);
    const tipo = firstRel<{ nombre?: string }>(r.tipos_servicio);
    const linea = firstRel<{ nombre?: string }>(r.lineas_maquina);
    const mod = firstRel<{ nombre?: string; remota?: boolean }>(r.modalidades);
    const motivo = firstRel<{ nombre?: string }>(r.motivos_espera);
    const techId = r.tecnico_id as string | null;
    const techName = techId ? (techById.get(techId) ?? '') : '';
    const baseClient = String(cli?.razon_social ?? r.cliente_texto ?? '').trim();
    const ciudadName = ciudad?.nombre?.trim() || '';
    const displayClient = ciudadName ? `${baseClient} (${ciudadName})` : baseClient;

    const rawPriority = String(r.prioridad ?? 'programada').toLowerCase();
    const mappedPriority: ServicePriority =
      rawPriority === 'critica' ||
      rawPriority === 'alta' ||
      rawPriority === 'media' ||
      rawPriority === 'programada'
        ? (rawPriority as ServicePriority)
        : rawPriority === 'urgente'
          ? 'alta'
          : 'programada';

    return {
      id: String(r.id),
      orderNumber: `#${String(idx + 1).padStart(4, '0')}`,
      priority: mappedPriority,
      time: r.hora ? String(r.hora).slice(0, 5) : '',
      technicianName: techName || 'Sin asignar',
      clientName: displayClient,
      modality: modalityFromRptech(mod),
      serviceDescription: String(tipo?.nombre ?? ''),
      machineModel: String(linea?.nombre ?? ''),
      state: stateFromRptech(String(r.estado ?? 'programado'), Boolean(techName), motivo?.nombre),
      waitReason: motivo?.nombre ?? undefined,
      serviceDate: r.fecha ? String(r.fecha) : '',
      closed: false,
      cancelled: false,
    };
  });
}

export async function getPendingFollowup(): Promise<number> {
  if (!isSupabaseConfigured) return readLocalFollowup();
  return 0;
}

export async function savePendingFollowup(count: number): Promise<void> {
  if (!isSupabaseConfigured) {
    writeLocalFollowup(count);
  }
}

export async function saveService(item: ServiceItem): Promise<void> {
  if (!isSupabaseConfigured) {
    const current = readLocalServices();
    const exists = current.some((entry) => entry.id === item.id);
    const next = exists
      ? current.map((entry) => (entry.id === item.id ? item : entry))
      : [...current, item];
    writeLocalServices(next);
    return;
  }

  const db = getSupabase();
  let tecnicoId: string | null = null;
  const cleanTech = item.technicianName.trim();
  if (cleanTech && cleanTech.toLowerCase() !== 'sin asignar' && cleanTech.toLowerCase() !== 'no asignado') {
    const { data: people } = await db
      .from('asistencia_personas')
      .select('id, nombre_mostrar, nombre_corto');
    const norm = cleanTech.toLowerCase();
    const match = (
      (people ?? []) as Array<{ id: string; nombre_mostrar: string; nombre_corto: string | null }>
    ).find(
      (p) =>
        p.nombre_mostrar.trim().toLowerCase() === norm ||
        (p.nombre_corto ?? '').trim().toLowerCase() === norm,
    );
    tecnicoId = match?.id ?? null;
  }

  const parsedClient = splitClientCity(item.clientName);
  const manual: SimonServicioManual = {
    id: item.id,
    origen: 'manual',
    numero_orden: item.orderNumber || null,
    fecha: item.serviceDate?.trim() || '',
    hora: item.time?.trim() || null,
    cliente_id: null,
    cliente_texto: parsedClient.client || item.clientName.trim(),
    atencion: modalityToRptech(item.modality),
    tipo_servicio: item.serviceDescription.trim(),
    maquina: item.machineModel.trim() || null,
    tecnico_id: tecnicoId,
    acompanante_id: null,
    prioridad:
      item.priority === 'critica' ||
      item.priority === 'alta' ||
      item.priority === 'media' ||
      item.priority === 'programada'
        ? item.priority
        : item.priority === 'urgente'
          ? 'alta'
          : 'programada',
    estado: stateToRptech(item.state),
    motivo_espera: item.waitReason ?? null,
    posventa_pendiente: item.state === 'terminado',
  };

  await upsertServicioManualRow(manual, parsedClient.city || null);
}

export async function deleteService(id: string): Promise<void> {
  if (!isSupabaseConfigured) {
    writeLocalServices(readLocalServices().filter((entry) => entry.id !== id));
    return;
  }
  await deleteServicioManualRow(id);
}

export async function fetchServicesData(): Promise<ServicesData> {
  const [items, pendingFollowupCount] = await Promise.all([listServices(), getPendingFollowup()]);
  const today = todayKey();
  const visible = items.filter((item) => !item.closed && !item.cancelled);
  const todayItems = visible.filter((item) => dayGroupOf(item.serviceDate, today) === 'hoy');

  return {
    metrics: {
      totalToday: todayItems.length,
      urgentCount: todayItems.filter((item) => item.priority === 'urgente').length,
      inProgressCount: todayItems.filter((item) => item.state === 'atendiendo').length,
      unassignedCount: todayItems.filter(
        (item) =>
          item.state === 'sin_tecnico' ||
          !item.technicianName ||
          item.technicianName.trim().toLowerCase() === 'sin asignar',
      ).length,
      pendingFollowupCount,
    },
    items: visible,
  };
}
