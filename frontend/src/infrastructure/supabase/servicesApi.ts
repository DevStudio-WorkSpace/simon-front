import type {
  ServiceItem,
  ServiceModality,
  ServicePriority,
  ServiceState,
  ServicesData,
} from '../../domain/models';
import { mockServices, mockServicesMetrics } from '../mocks/services.mock';
import { getSupabase, isSupabaseConfigured } from './client';
import { dayGroupOf, todayKey } from '../../lib/serviceDays';

const TABLE = 'services';
const BOARD_TABLE = 'service_board';
const LOCAL_SERVICES_KEY = 'simon-local-services';
const LOCAL_FOLLOWUP_KEY = 'simon-local-services-followup';
// Sentinel ISO date used only if Supabase's `services.service_date` column still has a NOT NULL constraint.
const UNSCHEDULED_DATE_SENTINEL = '9999-12-31';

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

interface ServiceRow {
  id: string;
  order_number: string;
  priority: ServicePriority;
  time: string;
  technician_name: string;
  client_name: string;
  modality: ServiceModality;
  service_description: string;
  machine_model: string;
  state: ServiceState;
  wait_reason: string | null;
  service_date: string | null;
  closed: boolean;
  cancelled: boolean;
}

function toModel(row: ServiceRow): ServiceItem {
  return {
    id: row.id,
    orderNumber: row.order_number,
    priority: row.priority,
    time: row.time,
    technicianName: row.technician_name,
    clientName: row.client_name,
    modality: row.modality,
    serviceDescription: row.service_description,
    machineModel: row.machine_model,
    state: row.state,
    waitReason: row.wait_reason ?? undefined,
    serviceDate:
      !row.service_date || row.service_date === UNSCHEDULED_DATE_SENTINEL ? '' : row.service_date,
    closed: row.closed,
    cancelled: row.cancelled,
  };
}

function toRow(item: ServiceItem): ServiceRow {
  return {
    id: item.id,
    order_number: item.orderNumber,
    priority: item.priority,
    time: item.time,
    technician_name: item.technicianName,
    client_name: item.clientName,
    modality: item.modality,
    service_description: item.serviceDescription,
    machine_model: item.machineModel,
    state: item.state,
    wait_reason: item.waitReason ?? null,
    service_date: item.serviceDate === undefined ? todayKey() : item.serviceDate || null,
    closed: item.closed,
    cancelled: item.cancelled,
  };
}

/** Todos los servicios de la base (incluye cerrados/anulados, para el admin). */
export async function listServices(): Promise<ServiceItem[]> {
  if (!isSupabaseConfigured) {
    return readLocalServices().sort((a, b) => a.orderNumber.localeCompare(b.orderNumber));
  }
  const { data, error } = await getSupabase().from(TABLE).select('*').order('order_number');
  if (error) throw new Error(error.message);
  return (data as ServiceRow[]).map(toModel);
}

export async function getPendingFollowup(): Promise<number> {
  if (!isSupabaseConfigured) return readLocalFollowup();
  const { data, error } = await getSupabase()
    .from(BOARD_TABLE)
    .select('pending_followup_count')
    .eq('id', 1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.pending_followup_count ?? 0;
}

export async function savePendingFollowup(count: number): Promise<void> {
  if (!isSupabaseConfigured) {
    writeLocalFollowup(count);
    return;
  }
  const { error } = await getSupabase()
    .from(BOARD_TABLE)
    .upsert({ id: 1, pending_followup_count: count });
  if (error) throw new Error(error.message);
}

export async function saveService(item: ServiceItem): Promise<void> {
  if (!isSupabaseConfigured) {
    const current = readLocalServices();
    const normalized: ServiceItem = {
      ...item,
      serviceDate: item.serviceDate === undefined ? todayKey() : item.serviceDate,
    };
    const exists = current.some((entry) => entry.id === normalized.id);
    const next = exists
      ? current.map((entry) => (entry.id === normalized.id ? normalized : entry))
      : [...current, normalized];
    writeLocalServices(next);
    return;
  }
  const row = toRow(item);
  const { error } = await getSupabase().from(TABLE).upsert(row);
  if (error) {
    // If `service_date` is still NOT NULL in Postgres, persist unscheduled services using the sentinel date.
    const isNullDateConstraint =
      row.service_date === null &&
      (error.code === '23502' || error.message.toLowerCase().includes('service_date'));
    if (isNullDateConstraint) {
      const retry = await getSupabase()
        .from(TABLE)
        .upsert({ ...row, service_date: UNSCHEDULED_DATE_SENTINEL });
      if (!retry.error) return;
      throw new Error(retry.error.message);
    }
    throw new Error(error.message);
  }
}

export async function deleteService(id: string): Promise<void> {
  if (!isSupabaseConfigured) {
    writeLocalServices(readLocalServices().filter((entry) => entry.id !== id));
    return;
  }
  const { error } = await getSupabase().from(TABLE).delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/** Arma el contrato ServicesData que consume la vista 1; las métricas salen de los servicios vigentes. */
export async function fetchServicesData(): Promise<ServicesData> {
  const [all, pendingFollowupCount] = await Promise.all([listServices(), getPendingFollowup()]);
  const today = all.filter(
    (item) => !item.closed && !item.cancelled && dayGroupOf(item.serviceDate, todayKey()) === 'hoy',
  );
  return {
    metrics: {
      totalToday: today.length,
      urgentCount: today.filter((item) => item.priority === 'urgente').length,
      inProgressCount: today.filter((item) => item.state === 'atendiendo').length,
      unassignedCount: today.filter((item) => item.state === 'sin_tecnico').length,
      pendingFollowupCount,
    },
    items: all,
  };
}
