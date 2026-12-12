import type { RankingContributor, RankingData } from '../../../domain/models';
import type {
  AsistenciaDiaRow,
  ImportacionError,
  ImportacionFilaInput,
  ImportacionMarcacionesResponse,
  ProgramacionServicioItem,
  PuntualidadDiaEquipoItem,
  PuntualidadDiaPersona,
  PuntualidadDiaSemanaItem,
  PuntualidadMesPersona,
  PuntualidadMesSemanaMeta,
  PuntualidadSemanaCelda,
  PuntualidadSemanaDiaMeta,
  PuntualidadSemanaPersona,
  SimonAsistenciaEstado,
  SimonEvolucionTipo,
  SimonModuleDataset,
  SimonNovedad,
  SimonPersona,
  SimonServicioEstado,
  VistaProgramacionResponse,
  VistaPuntualidadDiaResponse,
  VistaPuntualidadMesResponse,
  VistaPuntualidadSemanaResponse,
} from '../../../domain/models/sprint2';

const LIMA_TZ = 'America/Lima';

export function limaTodayKey(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: LIMA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '12';
  const day = parts.find((p) => p.type === 'day')?.value ?? '04';
  return `${year}-${month}-${day}`;
}

export function limaNowHHMMSS(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: LIMA_TZ,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const h = parts.find((p) => p.type === 'hour')?.value ?? '09';
  const m = parts.find((p) => p.type === 'minute')?.value ?? '00';
  const s = parts.find((p) => p.type === 'second')?.value ?? '00';
  return `${h}:${m}:${s}`;
}

export function parseTimeToSeconds(time: string): number {
  const [h = '0', m = '0', s = '0'] = time.trim().split(':');
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}

export function formatHHMM(time: string): string {
  const [h = '00', m = '00'] = time.trim().split(':');
  return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`;
}

/**
 * Formatea minutos de tardanza:
 * - < 60: "12 min" (compacto: "12m")
 * - >= 60: "1 hora y 6 minutos" (compacto: "1h 6m")
 */
export function formatTardinessMinutes(
  minutes: number | null | undefined,
  compact = false,
): string {
  const total = Math.max(0, Math.round(minutes ?? 0));
  if (total < 60) {
    return compact ? `${total}m` : `${total} min`;
  }
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (compact) {
    return m === 0 ? `${h}h` : `${h}h ${m}m`;
  }
  const hLabel = h === 1 ? '1 hora' : `${h} horas`;
  if (m === 0) return hLabel;
  const mLabel = m === 1 ? '1 minuto' : `${m} minutos`;
  return `${hLabel} y ${mLabel}`;
}

export function normalizeHHMMSS(time: string): string {
  const [h = '00', m = '00', s = '00'] = time.trim().split(':');
  return `${h.padStart(2, '0')}:${m.padStart(2, '0')}:${s.padStart(2, '0')}`;
}

/**
 * Formatea una entrada de hora libre a 24h HH:MM:
 * - "9:20" -> "09:20"
 * - "9:2"  -> "09:20"
 * - "8:05" -> "08:05"
 * - "8"    -> "08:00"
 */
export function formatTimeInput24h(raw: string): string | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;

  let hStr = '';
  let mStr = '';

  if (cleaned.includes(':')) {
    const parts = cleaned.split(':');
    if (parts.length > 2) return null;
    hStr = parts[0].replace(/\D/g, '');
    mStr = (parts[1] ?? '').replace(/\D/g, '');
    if (!hStr) return null;
    if (mStr.length === 0) mStr = '00';
    else if (mStr.length === 1)
      mStr = mStr.padEnd(2, '0'); // 9:2 -> 09:20
    else if (mStr.length > 2) mStr = mStr.slice(0, 2);
  } else {
    const digits = cleaned.replace(/\D/g, '');
    if (!digits) return null;
    if (digits.length <= 2) {
      hStr = digits;
      mStr = '00';
    } else if (digits.length === 3) {
      hStr = digits.slice(0, 1);
      mStr = digits.slice(1, 3);
    } else {
      hStr = digits.slice(0, 2);
      mStr = digits.slice(2, 4);
    }
  }

  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseDateUTC(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

export function formatDateUTC(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(iso: string, days: number): string {
  const dt = parseDateUTC(iso);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatDateUTC(dt);
}

/** 1 = Lunes .. 6 = Sábado, 7 = Domingo */
export function isoWeekday(iso: string): number {
  const day = parseDateUTC(iso).getUTCDay();
  return day === 0 ? 7 : day;
}

export function mondayOfWeek(iso: string): string {
  const wd = isoWeekday(iso);
  return addDaysISO(iso, -(wd - 1));
}

/** Limpia formas societarias (S.A.C., S.A., S.R.L., E.I.R.L.) del nombre del cliente */
// La ciudad va entre paréntesis al final del nombre del cliente: "Ciro (Gamarra)".
export function splitClientCity(name: string): { client: string; city: string } {
  const trimmed = name.trim();
  const match = trimmed.match(/^(.+?)\s*\(([^()]+)\)$/);
  return match ? { client: match[1].trim(), city: match[2].trim() } : { client: trimmed, city: '' };
}

export function cleanClientName(name: string): string {
  return name
    .replace(
      /\b(S\.?\s*A\.?\s*C\.?|S\.?\s*R\.?\s*L\.?|E\.?\s*I\.?\s*R\.?\s*L\.?|S\.?\s*A\.?)\.?$/i,
      '',
    )
    .trim()
    .replace(/[\s,.-]+$/, '');
}

/** Sugiere nombre_mostrar y nombre_corto desde formato de huellero "RAMOS/LUIS" */
export function suggestNamesFromHuellero(rawName: string): {
  nombre_mostrar: string;
  nombre_corto: string;
} {
  const cleaned = rawName.trim().replace(/\s+/g, ' ');
  const toTitle = (str: string) =>
    str
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

  if (cleaned.includes('/')) {
    const [apellido = '', nombre = ''] = cleaned.split('/');
    const first = toTitle(nombre);
    const last = toTitle(apellido);
    const full = `${first} ${last}`.trim();
    return {
      nombre_mostrar: full || toTitle(cleaned),
      nombre_corto: first.split(' ')[0] || full,
    };
  }
  const full = toTitle(cleaned);
  return {
    nombre_mostrar: full,
    nombre_corto: full.split(' ')[0] || full,
  };
}

function novedadLabel(tipo: SimonNovedad['tipo']): string {
  switch (tipo) {
    case 'vacaciones':
      return 'Vacaciones';
    case 'permiso':
      return 'Permiso';
    case 'licencia':
      return 'Licencia';
    case 'feriado':
      return 'Feriado';
    case 'falta':
      return 'Falta';
    case 'ingreso_en_cliente':
      return 'En cliente';
  }
}

export function shortNovedadMotivo(motivo: string | null | undefined): string {
  if (!motivo) return 'No aplica';
  const lower = motivo.toLowerCase();
  if (lower.startsWith('vac')) return 'Vac.';
  if (lower.startsWith('perm')) return 'Perm.';
  if (lower.startsWith('lic')) return 'Lic.';
  if (lower.startsWith('fer')) return 'Feriado';
  return motivo;
}

/**
 * Calcula la asistencia de una persona en un día según las Reglas de asistencia (SIMON Sprint 2).
 */
export function computePersonDayAttendance(
  persona: SimonPersona,
  fecha: string,
  dataset: SimonModuleDataset,
  nowDate: string = limaTodayKey(),
  nowTime: string = limaNowHHMMSS(),
): AsistenciaDiaRow | null {
  const wd = isoWeekday(fecha);
  const config = dataset.configuracion;
  const workdays = persona.dias_laborables ?? config.dias_laborables;

  // Novedades aplicables ese día
  const dayNovedades = dataset.novedades.filter(
    (n) =>
      fecha >= n.desde &&
      fecha <= n.hasta &&
      (n.persona_id === null || n.persona_id === persona.id),
  );

  // 1. Feriado, vacaciones, permiso, licencia mandan sobre cualquier marcación
  const exemptNovedad = dayNovedades.find(
    (n) =>
      n.tipo === 'feriado' ||
      n.tipo === 'vacaciones' ||
      n.tipo === 'permiso' ||
      n.tipo === 'licencia',
  );
  if (exemptNovedad) {
    return {
      persona_id: persona.id,
      fecha,
      estado: 'no_aplica',
      hora_ingreso: null,
      minutos: null,
      en_cliente: false,
      motivo: novedadLabel(exemptNovedad.tipo),
    };
  }

  const faltaNovedad = dayNovedades.find((n) => n.tipo === 'falta');
  const clienteNovedad = dayNovedades.find((n) => n.tipo === 'ingreso_en_cliente');

  // Primera marcación válida: huellero hasta ingreso_hasta (12:00:59); marcación manual del admin siempre cuenta
  const ingresoHastaSec = parseTimeToSeconds(`${config.ingreso_hasta}:59`);
  const validMarcaciones = dataset.marcaciones
    .filter(
      (m) =>
        m.persona_id === persona.id &&
        m.fecha === fecha &&
        (m.origen === 'manual' || parseTimeToSeconds(m.hora) <= ingresoHastaSec),
    )
    .sort((a, b) => parseTimeToSeconds(a.hora) - parseTimeToSeconds(b.hora));

  const firstPunch = validMarcaciones[0] ?? null;

  // 2. Ingreso en cliente (con hora_llegada y hora_limite)
  if (clienteNovedad && clienteNovedad.hora_llegada) {
    const arrivalSec = parseTimeToSeconds(clienteNovedad.hora_llegada);
    const limitStr = clienteNovedad.hora_limite || config.limite_en_cliente;
    const limitSec = parseTimeToSeconds(`${limitStr}:59`);
    const baseLimitSec = parseTimeToSeconds(`${limitStr}:00`);
    const isOnTime = arrivalSec <= limitSec;
    const tardyMins = isOnTime ? null : Math.max(1, Math.floor((arrivalSec - baseLimitSec) / 60));

    return {
      persona_id: persona.id,
      fecha,
      estado: isOnTime ? 'a_tiempo' : 'tardanza',
      hora_ingreso: formatHHMM(clienteNovedad.hora_llegada),
      minutos: tardyMins,
      en_cliente: true,
      motivo: 'En cliente',
      contradiccion_falta: Boolean(faltaNovedad),
    };
  }

  // 3. Marcación de ingreso (manda sobre falta registrada y vigencia, avisando contradicción)
  if (firstPunch) {
    const toleranciaStr = persona.tolerancia_hasta || config.tolerancia_hasta;
    const punchSec = parseTimeToSeconds(firstPunch.hora);
    const toleranciaMaxSec = parseTimeToSeconds(`${toleranciaStr}:59`);
    const toleranciaBaseSec = parseTimeToSeconds(`${toleranciaStr}:00`);

    const isOnTime = punchSec <= toleranciaMaxSec;
    const tardyMins = isOnTime
      ? null
      : Math.max(1, Math.floor((punchSec - toleranciaBaseSec) / 60));

    return {
      persona_id: persona.id,
      fecha,
      estado: isOnTime ? 'a_tiempo' : 'tardanza',
      hora_ingreso: formatHHMM(firstPunch.hora),
      minutos: tardyMins,
      en_cliente: false,
      motivo: null,
      contradiccion_falta: Boolean(faltaNovedad),
    };
  }

  // 4. Falta registrada sin marcación
  if (faltaNovedad) {
    return {
      persona_id: persona.id,
      fecha,
      estado: 'falta',
      hora_ingreso: null,
      minutos: null,
      en_cliente: false,
      motivo: 'Falta',
    };
  }

  // El domingo sin marcación ni novedad no aplica
  if (wd === 7) return null;

  // Fecha efectiva de inicio: la menor entre `persona.desde` y su primera marcación registrada.
  let effectiveDesde = persona.desde;
  for (const m of dataset.marcaciones) {
    if (m.persona_id === persona.id && m.fecha && (!effectiveDesde || m.fecha < effectiveDesde)) {
      effectiveDesde = m.fecha;
    }
  }

  // Fuera de vigencia de la persona sin registro explícito
  if ((effectiveDesde && fecha < effectiveDesde) || (persona.hasta && fecha > persona.hasta)) {
    return {
      persona_id: persona.id,
      fecha,
      estado: 'no_aplica',
      hora_ingreso: null,
      minutos: null,
      en_cliente: false,
      motivo: 'No vigente',
    };
  }

  // Día no laborable para esta persona sin registro explícito
  if (!workdays.includes(wd)) {
    return {
      persona_id: persona.id,
      fecha,
      estado: 'no_aplica',
      hora_ingreso: null,
      minutos: null,
      en_cliente: false,
      motivo: 'Día libre',
    };
  }

  // 5. Sin marcación ni novedad: si es hoy antes de la hora límite o fecha futura => pendiente
  const toleranciaStr = persona.tolerancia_hasta || config.tolerancia_hasta;
  const isFutureDay = fecha > nowDate;
  const isTodayBeforeLimit =
    fecha === nowDate && parseTimeToSeconds(nowTime) <= parseTimeToSeconds(`${toleranciaStr}:59`);

  if (isFutureDay || isTodayBeforeLimit) {
    return {
      persona_id: persona.id,
      fecha,
      estado: 'pendiente',
      hora_ingreso: null,
      minutos: null,
      en_cliente: false,
      motivo: null,
    };
  }

  // 6. Día pasado o límite superado sin marcación ni novedad => sin_registro
  const customMotivo = dataset.motivos_sin_registro?.[`${persona.id}|${fecha}`]?.trim();
  return {
    persona_id: persona.id,
    fecha,
    estado: 'sin_registro',
    hora_ingreso: null,
    minutos: null,
    en_cliente: false,
    motivo: customMotivo || 'Sin registro',
  };
}

/** simon_asistencia_dia(desde, hasta) solo para personas activas */
export function computeAsistenciaRango(
  desde: string,
  hasta: string,
  dataset: SimonModuleDataset,
  nowDate: string = limaTodayKey(),
  nowTime: string = limaNowHHMMSS(),
): AsistenciaDiaRow[] {
  const activePeople = dataset.personas.filter((p) => p.estado === 'activa');
  const rows: AsistenciaDiaRow[] = [];
  let cursor = desde;
  while (cursor <= hasta) {
    for (const p of activePeople) {
      const row = computePersonDayAttendance(p, cursor, dataset, nowDate, nowTime);
      if (row) rows.push(row);
    }
    cursor = addDaysISO(cursor, 1);
  }
  return rows;
}

function isSoporteTecnico(p: SimonPersona): boolean {
  return p.area === 'soporte_tecnico' || p.equipo_tecnico;
}

function sortPeopleTeamThenName(a: SimonPersona, b: SimonPersona): number {
  if (a.equipo_tecnico !== b.equipo_tecnico) return a.equipo_tecnico ? -1 : 1;
  return a.nombre_mostrar.localeCompare(b.nombre_mostrar, 'es');
}

// ============================================================================
// 1. simon_vista_programacion
// ============================================================================

export function computeVistaProgramacion(
  dataset: SimonModuleDataset,
  fecha: string = limaTodayKey(),
): VistaProgramacionResponse {
  const fuente = dataset.configuracion.fuente_servicios;
  const personaMap = new Map(dataset.personas.map((p) => [p.id, p]));
  const shortNames = dataset.configuracion.nombres_servicio;

  const allowedOrigin = dataset.servicios.filter((s) => {
    if (s.cerrado || s.anulado) return false;
    if (fuente === 'rptech') return s.origen === 'rptech';
    if (fuente === 'manual') return s.origen === 'manual';
    return true;
  });

  // Por llamar: casos terminados con posventa_pendiente de CUALQUIER fecha
  const porLlamar = allowedOrigin.filter(
    (s) => s.estado === 'terminado' && s.posventa_pendiente,
  ).length;

  // Qué entra en la lista: hoy, futuros, sin fecha (por agendar), sin técnico y en espera
  const visibleRaw = allowedOrigin.filter((s) => {
    const isSinTecnico = !s.tecnico_id && s.estado !== 'terminado';
    const isEnEspera = s.estado === 'en_espera';
    const isHoy = s.fecha === fecha;
    const isFuture = Boolean(s.fecha) && s.fecha > fecha && s.estado !== 'terminado';
    const isUnscheduled = !s.fecha && s.estado !== 'terminado';
    return isHoy || isFuture || isUnscheduled || isSinTecnico || isEnEspera;
  });

  const mapped: Omit<ProgramacionServicioItem, 'n'>[] = visibleRaw.map((s) => {
    const resolvedEstado: SimonServicioEstado =
      !s.tecnico_id && s.estado === 'programado' ? 'sin_tecnico' : s.estado;
    const tecnico = s.tecnico_id ? (personaMap.get(s.tecnico_id)?.nombre_corto ?? null) : null;
    const acompanante = s.acompanante_id
      ? (personaMap.get(s.acompanante_id)?.nombre_corto ?? null)
      : null;

    return {
      origen: s.origen,
      numero_orden: s.numero_orden,
      cliente: s.cliente_texto,
      atencion: s.atencion,
      servicio: shortNames[s.tipo_servicio] ?? s.tipo_servicio,
      maquina: s.maquina,
      tecnico,
      acompanante,
      fecha: s.fecha,
      hora: s.hora,
      prioridad: s.origen === 'rptech' ? 'normal' : s.prioridad,
      estado: resolvedEstado,
      motivo_espera: s.motivo_espera,
    };
  });

  // Orden: urgentes primero; luego con hora por hora; luego sin hora por fecha; terminados al final
  mapped.sort((a, b) => {
    const aDone = a.estado === 'terminado' ? 1 : 0;
    const bDone = b.estado === 'terminado' ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;

    const aUrg = a.prioridad === 'urgente' ? 0 : 1;
    const bUrg = b.prioridad === 'urgente' ? 0 : 1;
    if (aUrg !== bUrg) return aUrg - bUrg;

    const aHasTime = a.hora ? 0 : 1;
    const bHasTime = b.hora ? 0 : 1;
    if (aHasTime !== bHasTime) return aHasTime - bHasTime;

    if (a.hora && b.hora && a.hora !== b.hora) {
      return a.hora.localeCompare(b.hora);
    }
    if (a.fecha !== b.fecha) return a.fecha.localeCompare(b.fecha);
    return a.cliente.localeCompare(b.cliente, 'es');
  });

  const servicios: ProgramacionServicioItem[] = mapped.map((item, idx) => ({
    n: idx + 1,
    ...item,
  }));

  const serviciosHoy = servicios.filter(
    (s) => s.fecha === fecha || s.estado === 'sin_tecnico',
  ).length;
  const urgentes = servicios.filter(
    (s) => s.prioridad === 'urgente' && s.estado !== 'terminado',
  ).length;
  const atendiendo = servicios.filter((s) => s.estado === 'atendiendo').length;
  const sinTecnico = servicios.filter((s) => s.estado === 'sin_tecnico').length;

  return {
    fecha,
    fuente,
    indicadores: {
      servicios_hoy: serviciosHoy,
      urgentes,
      atendiendo,
      sin_tecnico: sinTecnico,
      por_llamar: porLlamar,
    },
    servicios,
  };
}

// ============================================================================
// 2. simon_vista_puntualidad_dia
// ============================================================================

export function computeVistaPuntualidadDia(
  dataset: SimonModuleDataset,
  fecha: string = limaTodayKey(),
  nowDate: string = limaTodayKey(),
  nowTime: string = limaNowHHMMSS(),
): VistaPuntualidadDiaResponse {
  const config = dataset.configuracion;
  const activePeople = dataset.personas.filter((p) => p.estado === 'activa');
  const limitePasado =
    fecha < nowDate ||
    (fecha === nowDate &&
      parseTimeToSeconds(nowTime) > parseTimeToSeconds(`${config.tolerancia_hasta}:59`));

  const dayRows = activePeople.map((p) => {
    const att = computePersonDayAttendance(p, fecha, dataset, nowDate, nowTime);
    return {
      persona: p,
      att:
        att ??
        ({
          persona_id: p.id,
          fecha,
          estado: 'no_aplica',
          hora_ingreso: null,
          minutos: null,
          en_cliente: false,
          motivo: 'Domingo',
        } as AsistenciaDiaRow),
    };
  });

  const groupRank = (estado: SimonAsistenciaEstado): number => {
    if (estado === 'a_tiempo' || estado === 'tardanza') return 0;
    if (estado === 'pendiente') return 1;
    if (estado === 'sin_registro') return 2;
    if (estado === 'falta') return 3;
    return 4; // no_aplica
  };

  dayRows.sort((a, b) => {
    // Equipo técnico primero, luego el resto; dentro de cada grupo por orden de ingreso.
    const teamDiff = (a.persona.equipo_tecnico ? 0 : 1) - (b.persona.equipo_tecnico ? 0 : 1);
    if (teamDiff !== 0) return teamDiff;

    const aTime = a.att.hora_ingreso ? parseTimeToSeconds(a.att.hora_ingreso) : null;
    const bTime = b.att.hora_ingreso ? parseTimeToSeconds(b.att.hora_ingreso) : null;
    if (aTime !== null && bTime !== null && aTime !== bTime) return aTime - bTime;
    if (aTime !== null && bTime === null) return -1;
    if (aTime === null && bTime !== null) return 1;

    const ga = groupRank(a.att.estado);
    const gb = groupRank(b.att.estado);
    if (ga !== gb) return ga - gb;
    return a.persona.nombre_mostrar.localeCompare(b.persona.nombre_mostrar, 'es');
  });

  const personas: PuntualidadDiaPersona[] = dayRows.map(({ persona, att }, idx) => ({
    orden: idx + 1,
    persona_id: persona.id,
    nombre: persona.nombre_mostrar,
    equipo_tecnico: persona.equipo_tecnico,
    estado: att.estado,
    hora: att.hora_ingreso,
    minutos: att.minutos,
    en_cliente: att.en_cliente,
    motivo: att.motivo,
  }));

  const resumen = {
    a_tiempo: personas.filter((p) => p.estado === 'a_tiempo').length,
    tardanzas: personas.filter((p) => p.estado === 'tardanza').length,
    sin_registro: personas.filter((p) => p.estado === 'sin_registro').length,
    faltas: personas.filter((p) => p.estado === 'falta').length,
    no_aplica: personas.filter((p) => p.estado === 'no_aplica').length,
    pendientes: personas.filter((p) => p.estado === 'pendiente').length,
    personal: personas.length,
  };

  // Semana en curso (lunes a sábado)
  const lunes = mondayOfWeek(fecha);
  const sabado = addDaysISO(lunes, 5);
  const weekDias: PuntualidadDiaSemanaItem[] = [];
  let sumOnTimeWeek = 0;
  let sumIngresosWeek = 0;

  let techOnTime = 0;
  let techIngresos = 0;
  let restOnTime = 0;
  let restIngresos = 0;

  for (let i = 0; i < 6; i++) {
    const d = addDaysISO(lunes, i);
    if (d > fecha) {
      weekDias.push({ fecha: d, a_tiempo: 0, ingresos: 0, porcentaje: null });
      continue;
    }
    let dayOnTime = 0;
    let dayIngresos = 0;
    for (const p of activePeople) {
      const att = computePersonDayAttendance(p, d, dataset, nowDate, nowTime);
      if (!att) continue;
      if (att.estado === 'a_tiempo' || att.estado === 'tardanza') {
        dayIngresos += 1;
        if (att.estado === 'a_tiempo') dayOnTime += 1;
        if (p.equipo_tecnico) {
          techIngresos += 1;
          if (att.estado === 'a_tiempo') techOnTime += 1;
        } else {
          restIngresos += 1;
          if (att.estado === 'a_tiempo') restOnTime += 1;
        }
      }
    }
    sumOnTimeWeek += dayOnTime;
    sumIngresosWeek += dayIngresos;
    weekDias.push({
      fecha: d,
      a_tiempo: dayOnTime,
      ingresos: dayIngresos,
      porcentaje: dayIngresos > 0 ? Math.round((dayOnTime / dayIngresos) * 100) : null,
    });
  }

  const equipos: PuntualidadDiaEquipoItem[] = [
    {
      equipo: 'tecnico',
      a_tiempo: techOnTime,
      ingresos: techIngresos,
      porcentaje: techIngresos > 0 ? Math.round((techOnTime / techIngresos) * 100) : null,
    },
    {
      equipo: 'resto',
      a_tiempo: restOnTime,
      ingresos: restIngresos,
      porcentaje: restIngresos > 0 ? Math.round((restOnTime / restIngresos) * 100) : null,
    },
  ];

  return {
    fecha,
    hora_entrada: config.hora_entrada,
    tolerancia_hasta: config.tolerancia_hasta,
    limite_pasado: limitePasado,
    resumen,
    personas,
    semana: {
      desde: lunes,
      hasta: sabado,
      promedio: sumIngresosWeek > 0 ? Math.round((sumOnTimeWeek / sumIngresosWeek) * 100) : null,
      dias: weekDias,
    },
    equipos,
    meta: config.meta_texto,
  };
}

// ============================================================================
// 3. simon_vista_puntualidad_semana
// ============================================================================

export function getLastCompleteWeekMonday(todayISO: string = limaTodayKey()): string {
  const currentMonday = mondayOfWeek(todayISO);
  // Si hoy es domingo (7), la semana que acaba de terminar (lunes hace 6 días) ya está completa
  if (isoWeekday(todayISO) === 7) return currentMonday;
  return addDaysISO(currentMonday, -7);
}

export function computeVistaPuntualidadSemana(
  dataset: SimonModuleDataset,
  pLunes?: string,
  nowDate: string = limaTodayKey(),
  nowTime: string = limaNowHHMMSS(),
): VistaPuntualidadSemanaResponse {
  const lunes = mondayOfWeek(pLunes ?? nowDate);
  const sabado = addDaysISO(lunes, 5);

  const dias: PuntualidadSemanaDiaMeta[] = [];
  for (let i = 0; i < 6; i++) {
    const fecha = addDaysISO(lunes, i);
    const isHoliday = dataset.novedades.some(
      (n) => n.persona_id === null && n.tipo === 'feriado' && fecha >= n.desde && fecha <= n.hasta,
    );
    dias.push({ fecha, feriado: isHoliday });
  }

  const activePeople = dataset.personas
    .filter((p) => p.estado === 'activa')
    .sort(sortPeopleTeamThenName);

  // Puntaje para ordenar del más puntual al más tardón; no se muestra en la TV.
  const score = new Map<string, { faltas: number; minutosTarde: number }>();

  const personas: PuntualidadSemanaPersona[] = activePeople.map((p) => {
    let onTime = 0;
    let ingresos = 0;
    let faltas = 0;
    let minutosTarde = 0;
    const celdas: PuntualidadSemanaCelda[] = dias.map(({ fecha }) => {
      const att = computePersonDayAttendance(p, fecha, dataset, nowDate, nowTime);
      if (!att) return { fecha, estado: 'no_aplica', motivo: 'No aplica' };
      if (att.estado === 'a_tiempo') {
        onTime += 1;
        ingresos += 1;
        return { fecha, estado: 'a_tiempo' };
      }
      if (att.estado === 'tardanza') {
        ingresos += 1;
        minutosTarde += att.minutos ?? 0;
        return { fecha, estado: 'tardanza', minutos: att.minutos };
      }
      if (att.estado === 'falta') {
        faltas += 1;
        return { fecha, estado: 'falta' };
      }
      if (att.estado === 'no_aplica') {
        return { fecha, estado: 'no_aplica', motivo: att.motivo ?? 'No aplica' };
      }
      if (att.estado === 'pendiente') {
        const customMotivo = dataset.motivos_sin_registro?.[`${p.id}|${fecha}`]?.trim();
        return { fecha, estado: 'pendiente', motivo: customMotivo || null };
      }
      const customMotivo = dataset.motivos_sin_registro?.[`${p.id}|${fecha}`]?.trim();
      return { fecha, estado: 'sin_registro', motivo: customMotivo || null };
    });

    score.set(p.id, { faltas, minutosTarde });
    return {
      persona_id: p.id,
      nombre: p.nombre_mostrar,
      // La llave marca a Soporte técnico: el área ya está cargada para todos, la casilla no.
      equipo_tecnico: isSoporteTecnico(p),
      celdas,
      a_tiempo: onTime,
      ingresos,
    };
  });

  const ratio = (x: PuntualidadSemanaPersona): number => {
    const esperados = x.ingresos + (score.get(x.persona_id)?.faltas ?? 0);
    return esperados > 0 ? x.a_tiempo / esperados : -1;
  };
  personas.sort((a, b) => {
    if (a.equipo_tecnico !== b.equipo_tecnico) return a.equipo_tecnico ? -1 : 1;
    const r = ratio(b) - ratio(a);
    if (r !== 0) return r;
    if (a.a_tiempo !== b.a_tiempo) return b.a_tiempo - a.a_tiempo;
    const sa = score.get(a.persona_id)!;
    const sb = score.get(b.persona_id)!;
    // Una falta pesa más que cualquier tardanza.
    if (sa.faltas !== sb.faltas) return sa.faltas - sb.faltas;
    if (sa.minutosTarde !== sb.minutosTarde) return sa.minutosTarde - sb.minutosTarde;
    return a.nombre.localeCompare(b.nombre, 'es');
  });

  return {
    desde: lunes,
    hasta: sabado,
    dias,
    personas,
  };
}

// ============================================================================
// 4. simon_vista_puntualidad_mes
// ============================================================================

/** Devuelve las semanas laborables (lunes–sábado) acotadas del 1 al último día del mes */
export function getWeeksOfMonthByThursday(
  anio: number,
  mes: number,
  todayISO: string = limaTodayKey(),
): PuntualidadMesSemanaMeta[] {
  const firstISO = formatDateUTC(new Date(Date.UTC(anio, mes - 1, 1)));
  const lastISO = formatDateUTC(new Date(Date.UTC(anio, mes, 0)));
  let monday = mondayOfWeek(firstISO);
  const weeks: PuntualidadMesSemanaMeta[] = [];

  while (monday <= lastISO) {
    const saturday = addDaysISO(monday, 5);
    const desde = monday < firstISO ? firstISO : monday;
    const hasta = saturday > lastISO ? lastISO : saturday;
    if (desde <= hasta) {
      weeks.push({
        desde,
        hasta,
        completa: hasta < todayISO,
      });
    }
    monday = addDaysISO(monday, 7);
  }
  return weeks;
}

export function computeVistaPuntualidadMes(
  dataset: SimonModuleDataset,
  pAnio?: number,
  pMes?: number,
  nowDate: string = limaTodayKey(),
  nowTime: string = limaNowHHMMSS(),
): VistaPuntualidadMesResponse {
  const todayParts = parseDateUTC(nowDate);
  const targetYear = pAnio ?? todayParts.getUTCFullYear();
  const targetMonth = pMes ?? todayParts.getUTCMonth() + 1;

  const semanas = getWeeksOfMonthByThursday(targetYear, targetMonth, nowDate);
  const allComplete = semanas.every((w) => w.completa);
  const periodo: 'cerrado' | 'parcial' = allComplete ? 'cerrado' : 'parcial';
  const al = periodo === 'parcial' ? nowDate : null;

  const activePeople = dataset.personas
    .filter((p) => p.estado === 'activa')
    .sort(sortPeopleTeamThenName);

  const personas: PuntualidadMesPersona[] = activePeople.map((p) => {
    const exactValues: Array<number | null> = [];
    const roundedValues: Array<number | null> = [];

    for (const sem of semanas) {
      let onTime = 0;
      let ingresos = 0;
      for (let d = sem.desde; d <= sem.hasta; d = addDaysISO(d, 1)) {
        const att = computePersonDayAttendance(p, d, dataset, nowDate, nowTime);
        if (att && (att.estado === 'a_tiempo' || att.estado === 'tardanza')) {
          ingresos += 1;
          if (att.estado === 'a_tiempo') onTime += 1;
        }
      }
      if (ingresos === 0) {
        exactValues.push(null);
        roundedValues.push(null);
      } else {
        const exact = (onTime / ingresos) * 100;
        exactValues.push(exact);
        roundedValues.push(Math.round(exact));
      }
    }

    // Evolución: compara la última semana con datos vs la primera con datos (semanas transcurridas que ya tienen datos).
    const firstIdx = exactValues.findIndex((v) => v !== null);
    let lastWithDataIdx = -1;
    for (let i = semanas.length - 1; i >= 0; i--) {
      if (exactValues[i] !== null) {
        lastWithDataIdx = i;
        break;
      }
    }

    let tipo: SimonEvolucionTipo = 'sin_datos';
    let pp: number | null = null;

    if (firstIdx !== -1 && lastWithDataIdx !== -1 && lastWithDataIdx > firstIdx) {
      const diff = Math.round(exactValues[lastWithDataIdx]! - exactValues[firstIdx]!);
      pp = diff;
      if (diff >= 1) tipo = 'mejoro';
      else if (diff <= -1) tipo = 'empeoro';
      else tipo = 'se_mantuvo';
    }

    return {
      persona_id: p.id,
      nombre: p.nombre_mostrar,
      equipo_tecnico: p.equipo_tecnico,
      porcentajes: roundedValues,
      evolucion: { tipo, pp },
    };
  });

  return {
    anio: targetYear,
    mes: targetMonth,
    periodo,
    al,
    semanas,
    personas,
  };
}

// ============================================================================
// 4b. Ranking mensual real (Puntualidad + Asistencia + Servicios, Top 3)
// ============================================================================

const RANKING_MONTHS_FULL = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function normalizePersonKey(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export interface RankingServiceInput {
  technicianName?: string | null;
  state: string;
  serviceDate?: string | null;
  cancelled?: boolean;
  reopened?: boolean;
}

/**
 * Calcula el ranking del mes actual usando el personal activo:
 * - Puntualidad: a tiempo (<= tolerancia) +10 pts, tardanza +5 pts, falta 0 pts.
 * - Asistencia: asistió el día (a tiempo o tardanza) +10 pts, ausente 0 pts.
 * - Servicios: +20 pts por servicio terminado sin reapertura en el mes actual.
 * Ordena descendentemente y devuelve solo los 3 primeros.
 */
export function computeRankingMes(
  dataset: SimonModuleDataset,
  externalServices?: ReadonlyArray<RankingServiceInput>,
  nowDate: string = limaTodayKey(),
  nowTime: string = limaNowHHMMSS(),
): RankingData {
  const todayParts = parseDateUTC(nowDate);
  const year = todayParts.getUTCFullYear();
  const month = todayParts.getUTCMonth() + 1;
  const monthName = RANKING_MONTHS_FULL[Math.max(0, Math.min(11, month - 1))];
  const firstISO = formatDateUTC(new Date(Date.UTC(year, month - 1, 1)));
  const lastISO = formatDateUTC(new Date(Date.UTC(year, month, 0)));
  const monthPrefix = firstISO.slice(0, 8); // YYYY-MM-

  const activePeople = dataset.personas.filter((p) => p.estado === 'activa');
  const useExternal = Array.isArray(externalServices) && externalServices.length > 0;

  const scored = activePeople.map((persona) => {
    let punctuality = 0;
    let attendance = 0;

    for (let d = firstISO; d <= lastISO; d = addDaysISO(d, 1)) {
      const att = computePersonDayAttendance(persona, d, dataset, nowDate, nowTime);
      if (!att) continue;
      if (att.estado === 'a_tiempo') {
        punctuality += 10;
        attendance += 10;
      } else if (att.estado === 'tardanza') {
        punctuality += 5;
        attendance += 10;
      }
    }

    let completedServices = 0;
    if (useExternal) {
      const fullKey = normalizePersonKey(persona.nombre_mostrar);
      const shortKey = normalizePersonKey(persona.nombre_corto);
      for (const s of externalServices) {
        if (s.cancelled || s.reopened || s.state !== 'terminado') continue;
        if (s.serviceDate && !s.serviceDate.startsWith(monthPrefix)) continue;
        const techKey = normalizePersonKey(s.technicianName);
        if (!techKey) continue;
        if (techKey === fullKey || (shortKey && techKey === shortKey)) {
          completedServices += 1;
        }
      }
    } else {
      for (const s of dataset.servicios) {
        if (s.anulado || s.estado !== 'terminado') continue;
        if (s.fecha && !s.fecha.startsWith(monthPrefix)) continue;
        if (s.tecnico_id === persona.id || s.acompanante_id === persona.id) {
          completedServices += 1;
        }
      }
    }

    const services = completedServices * 20;
    const totalPoints = punctuality + attendance + services;

    const factors: Array<{ label: string; value: number }> = [
      { label: 'Puntualidad', value: punctuality },
      { label: 'Asistencia', value: attendance },
      { label: 'Servicios', value: services },
    ];
    factors.sort((a, b) => b.value - a.value);
    const dominantFactor = factors[0].value > 0 ? factors[0].label : 'Sin puntos';

    return {
      technicianName: persona.nombre_mostrar,
      totalPoints,
      punctuality,
      attendance,
      services,
      dominantFactor,
    };
  });

  scored.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.punctuality !== a.punctuality) return b.punctuality - a.punctuality;
    if (b.services !== a.services) return b.services - a.services;
    return a.technicianName.localeCompare(b.technicianName, 'es');
  });

  const contributors: RankingContributor[] = scored.slice(0, 3).map((item, idx) => ({
    position: (idx + 1) as 1 | 2 | 3,
    technicianName: item.technicianName,
    totalPoints: item.totalPoints,
    breakdown: {
      punctuality: item.punctuality,
      attendance: item.attendance,
      training: 0,
      services: item.services,
    },
    attitudeSubtotal: item.punctuality + item.attendance,
    aptitudeSubtotal: item.services,
    dominantFactor: item.dominantFactor,
    growthHighlight: {
      factor: item.dominantFactor,
      gain: Math.max(item.punctuality, item.attendance, item.services),
    },
  }));

  return {
    monthName,
    contributors,
  };
}

// ============================================================================
// 5. simon_importar_marcaciones (sin duplicados, crea personas por_revisar)
// ============================================================================

export function runImportacionMarcaciones(
  archivo: string,
  filas: ImportacionFilaInput[],
  dataset: SimonModuleDataset,
): { nextDataset: SimonModuleDataset; result: ImportacionMarcacionesResponse } {
  const importacionId = `imp-${Date.now()}`;
  const personas = [...dataset.personas];
  const marcaciones = [...dataset.marcaciones];
  const errores: ImportacionError[] = [];

  const byCodigo = new Map<string, SimonPersona>();
  for (const p of personas) {
    if (p.codigo_huellero) byCodigo.set(p.codigo_huellero.trim(), p);
  }

  const existingKeys = new Set(
    marcaciones.map((m) => `${m.persona_id}|${m.fecha}|${normalizeHHMMSS(m.hora)}`),
  );

  let insertadas = 0;
  let repetidas = 0;
  let personasNuevas = 0;

  filas.forEach((row, idx) => {
    const filaNum = idx + 1;
    const codigo = (row.codigo || '').trim();
    const fecha = (row.fecha || '').trim();
    const hora = (row.hora || '').trim();

    if (!codigo || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^\d{1,2}:\d{2}(:\d{2})?$/.test(hora)) {
      errores.push({ fila: filaNum, motivo: 'Código, fecha (YYYY-MM-DD) u hora inválidos' });
      return;
    }

    let persona = byCodigo.get(codigo);
    if (!persona) {
      const suggested = suggestNamesFromHuellero(row.nombre || `Código ${codigo}`);
      persona = {
        id: `per-imp-${codigo}-${Date.now()}-${idx}`,
        nombre_mostrar: suggested.nombre_mostrar,
        nombre_corto: suggested.nombre_corto,
        nombre_huellero: row.nombre || null,
        codigo_huellero: codigo,
        perfil_id: null,
        area: 'por_confirmar',
        equipo_tecnico: false,
        hora_entrada: null,
        tolerancia_hasta: null,
        dias_laborables: null,
        desde: fecha,
        hasta: null,
        estado: 'por_revisar',
      };
      personas.push(persona);
      byCodigo.set(codigo, persona);
      personasNuevas += 1;
    }

    const normHora = normalizeHHMMSS(hora);
    const key = `${persona.id}|${fecha}|${normHora}`;
    if (existingKeys.has(key)) {
      repetidas += 1;
      return;
    }

    existingKeys.add(key);
    marcaciones.push({
      id: `mar-${importacionId}-${idx}`,
      persona_id: persona.id,
      fecha,
      hora: normHora,
      origen: 'huellero',
      importacion_id: importacionId,
    });
    insertadas += 1;
  });

  const nextDataset: SimonModuleDataset = {
    ...dataset,
    personas,
    marcaciones,
    importaciones: [
      {
        id: importacionId,
        archivo,
        fecha: new Date().toISOString(),
        filas: filas.length,
        insertadas,
        repetidas,
        personas_nuevas: personasNuevas,
      },
      ...dataset.importaciones,
    ],
  };

  return {
    nextDataset,
    result: {
      importacion_id: importacionId,
      filas: filas.length,
      insertadas,
      repetidas,
      personas_nuevas: personasNuevas,
      errores,
    },
  };
}
