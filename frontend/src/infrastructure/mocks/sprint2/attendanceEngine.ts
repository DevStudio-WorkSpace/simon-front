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
    else if (mStr.length === 1) mStr = mStr.padEnd(2, '0'); // 9:2 -> 09:20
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
export function cleanClientName(name: string): string {
  return name
    .replace(/\b(S\.?\s*A\.?\s*C\.?|S\.?\s*R\.?\s*L\.?|E\.?\s*I\.?\s*R\.?\s*L\.?|S\.?\s*A\.?)\.?$/i, '')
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
  // El domingo nunca aparece
  if (wd === 7) return null;

  const config = dataset.configuracion;
  const workdays = persona.dias_laborables ?? config.dias_laborables;

  // Fuera de vigencia de la persona (ingresó después o cesó antes)
  if (fecha < persona.desde || (persona.hasta && fecha > persona.hasta)) {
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

  // Día no laborable para esta persona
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

  // 3. Marcación de ingreso (manda sobre falta registrada, avisando contradicción)
  if (firstPunch) {
    const entradaStr = persona.hora_entrada || config.hora_entrada;
    const toleranciaStr = persona.tolerancia_hasta || config.tolerancia_hasta;
    const punchSec = parseTimeToSeconds(firstPunch.hora);
    const toleranciaMaxSec = parseTimeToSeconds(`${toleranciaStr}:59`);
    const entradaSec = parseTimeToSeconds(`${entradaStr}:00`);

    const isOnTime = punchSec <= toleranciaMaxSec;
    const tardyMins = isOnTime ? null : Math.max(1, Math.floor((punchSec - entradaSec) / 60));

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
  const porLlamar = allowedOrigin.filter((s) => s.estado === 'terminado' && s.posventa_pendiente).length;

  // Qué entra en la lista: visitas con fecha hoy, casos sin técnico y casos en espera
  const visibleRaw = allowedOrigin.filter((s) => {
    const isSinTecnico = !s.tecnico_id && s.estado !== 'terminado';
    const isEnEspera = s.estado === 'en_espera';
    const isHoy = s.fecha === fecha;
    return isHoy || isSinTecnico || isEnEspera;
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
  const urgentes = servicios.filter((s) => s.prioridad === 'urgente' && s.estado !== 'terminado').length;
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
    const ga = groupRank(a.att.estado);
    const gb = groupRank(b.att.estado);
    if (ga !== gb) return ga - gb;
    if (ga === 0 && a.att.hora_ingreso && b.att.hora_ingreso) {
      const diff =
        parseTimeToSeconds(a.att.hora_ingreso) - parseTimeToSeconds(b.att.hora_ingreso);
      if (diff !== 0) return diff;
    }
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
  const lunes = pLunes ? mondayOfWeek(pLunes) : getLastCompleteWeekMonday(nowDate);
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

  const personas: PuntualidadSemanaPersona[] = activePeople.map((p) => {
    let onTime = 0;
    let ingresos = 0;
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
        return { fecha, estado: 'tardanza', minutos: att.minutos };
      }
      if (att.estado === 'falta') return { fecha, estado: 'falta' };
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

    return {
      persona_id: p.id,
      nombre: p.nombre_mostrar,
      equipo_tecnico: p.equipo_tecnico,
      celdas,
      a_tiempo: onTime,
      ingresos,
    };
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

/** Devuelve todas las semanas (lunes–sábado) cuyo jueves cae en (anio, mes) */
export function getWeeksOfMonthByThursday(
  anio: number,
  mes: number,
  todayISO: string = limaTodayKey(),
): PuntualidadMesSemanaMeta[] {
  const firstDay = new Date(Date.UTC(anio, mes - 1, 1));
  const lastDay = new Date(Date.UTC(anio, mes, 0));
  // Retrocedemos al lunes anterior al día 1 y avanzamos de 7 en 7
  let monday = mondayOfWeek(formatDateUTC(firstDay));
  const lastISO = formatDateUTC(lastDay);
  const weeks: PuntualidadMesSemanaMeta[] = [];

  while (monday <= addDaysISO(lastISO, 6)) {
    const thursday = addDaysISO(monday, 3);
    const thuDate = parseDateUTC(thursday);
    if (thuDate.getUTCFullYear() === anio && thuDate.getUTCMonth() + 1 === mes) {
      const saturday = addDaysISO(monday, 5);
      weeks.push({
        desde: monday,
        hasta: saturday,
        completa: saturday < todayISO,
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
  let targetYear = pAnio ?? todayParts.getUTCFullYear();
  let targetMonth = pMes ?? todayParts.getUTCMonth() + 1;

  // Regla: sin año/mes, mostrar mes en curso si ya tiene >= 2 semanas completas; sino, mes anterior
  if (!pAnio && !pMes) {
    const currentMonthWeeks = getWeeksOfMonthByThursday(targetYear, targetMonth, nowDate);
    const completeCount = currentMonthWeeks.filter((w) => w.completa).length;
    if (completeCount < 2) {
      targetMonth -= 1;
      if (targetMonth === 0) {
        targetMonth = 12;
        targetYear -= 1;
      }
    }
  }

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
      for (let i = 0; i < 6; i++) {
        const d = addDaysISO(sem.desde, i);
        if (d > nowDate) continue;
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

    // Evolución: última semana completa con datos vs primera semana con datos (valores sin redondear)
    const firstIdx = exactValues.findIndex((v) => v !== null);
    let lastCompleteIdx = -1;
    for (let i = semanas.length - 1; i >= 0; i--) {
      if (semanas[i].completa && exactValues[i] !== null) {
        lastCompleteIdx = i;
        break;
      }
    }

    let tipo: SimonEvolucionTipo = 'sin_datos';
    let pp: number | null = null;

    if (firstIdx !== -1 && lastCompleteIdx !== -1 && lastCompleteIdx > firstIdx) {
      const diff = Math.round((exactValues[lastCompleteIdx]! - exactValues[firstIdx]!));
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
