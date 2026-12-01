import type {
  ServiceItem,
  ServiceModality,
  ServicePriority,
  ServiceState,
  ServicesData,
} from '../../domain/models';
import { getSupabase } from './client';
import { dayGroupOf, todayKey } from '../../lib/serviceDays';

const TABLE = 'services';
const BOARD_TABLE = 'service_board';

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
  service_date: string;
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
    serviceDate: row.service_date,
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
    service_date: item.serviceDate ?? todayKey(),
    closed: item.closed,
    cancelled: item.cancelled,
  };
}

/** Todos los servicios de la base (incluye cerrados/anulados, para el admin). */
export async function listServices(): Promise<ServiceItem[]> {
  const { data, error } = await getSupabase().from(TABLE).select('*').order('order_number');
  if (error) throw new Error(error.message);
  return (data as ServiceRow[]).map(toModel);
}

export async function getPendingFollowup(): Promise<number> {
  const { data, error } = await getSupabase()
    .from(BOARD_TABLE)
    .select('pending_followup_count')
    .eq('id', 1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.pending_followup_count ?? 0;
}

export async function savePendingFollowup(count: number): Promise<void> {
  const { error } = await getSupabase()
    .from(BOARD_TABLE)
    .upsert({ id: 1, pending_followup_count: count });
  if (error) throw new Error(error.message);
}

export async function saveService(item: ServiceItem): Promise<void> {
  const { error } = await getSupabase().from(TABLE).upsert(toRow(item));
  if (error) throw new Error(error.message);
}

export async function deleteService(id: string): Promise<void> {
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
