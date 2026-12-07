import type {
  SimonConfiguracion,
  SimonMarcacion,
  SimonModuleDataset,
  SimonNovedad,
  SimonPersona,
  SimonServicioManual,
} from '../../../domain/models/sprint2';
import { addDaysISO, limaTodayKey, mondayOfWeek } from './attendanceEngine';

/** Catálogos de RP-TECH simulados para evitar texto libre en /admin */
export const RPTECH_CATALOGS = {
  clientes: [
    'Textiles Andinos S.A.C.',
    'Estampados Lucero S.R.L.',
    'Gráfica Horizonte E.I.R.L.',
    'Confecciones Pacífico S.A.',
    'Sublimados Norte S.A.C.',
    'Impresiones Sol Naciente',
    'Bordados del Sur S.A.C.',
    'Taller Creativo Lima',
    'Moda Urbana Perú S.A.C.',
    'Inversiones ColorPro S.A.C.',
  ],
  tiposServicio: [
    'Inspección y diagnóstico',
    'Instalación',
    'Mantenimiento general',
    'Entrenamiento técnico',
    'Perfilación de color',
  ],
  lineasMaquina: ['DTF', 'Sublimación', 'UV', 'TX4', 'Plotter Eco', 'Calandra'],
  motivosEspera: [
    'Espera repuesto',
    'Confirmación de cliente',
    'Falta de insumos',
    'Reprogramado por acceso',
  ],
};

export const DEFAULT_PREVIEW_URL = 'https://simon-front-eight.vercel.app/';

export const DEFAULT_SIMON_CONFIG: SimonConfiguracion = {
  hora_entrada: '08:45',
  tolerancia_hasta: '08:50',
  ingreso_hasta: '12:00',
  dias_laborables: [1, 2, 3, 4, 5, 6],
  limite_en_cliente: '09:30',
  fuente_servicios: 'ambas',
  nombres_servicio: {
    'Inspección y diagnóstico': 'Inspección',
    Instalación: 'Instalación',
    'Mantenimiento general': 'Mantenimiento',
    'Entrenamiento técnico': 'Entrenamiento',
    'Perfilación de color': 'Perfilación',
  },
  meta_texto: 'Meta de mañana: 0 tardanzas',
  minutos_pausa: 10,
  url_vista_previa: DEFAULT_PREVIEW_URL,
};

/** 15 personas ficticias: 5 equipo técnico, 8 resto activo, 2 por_revisar */
const BASE_PERSONAS: SimonPersona[] = [
  {
    id: 'per-01',
    nombre_mostrar: 'Luis Ramos',
    nombre_corto: 'Luis',
    nombre_huellero: 'RAMOS/LUIS',
    codigo_huellero: '101',
    perfil_id: 'prof-01',
    area: 'soporte_tecnico',
    equipo_tecnico: true,
    hora_entrada: null,
    tolerancia_hasta: null,
    dias_laborables: null,
    desde: '2025-01-10',
    hasta: null,
    estado: 'activa',
  },
  {
    id: 'per-02',
    nombre_mostrar: 'Mateo Paredes',
    nombre_corto: 'Mateo',
    nombre_huellero: 'PAREDES/MATEO',
    codigo_huellero: '102',
    perfil_id: 'prof-02',
    area: 'soporte_tecnico',
    equipo_tecnico: true,
    hora_entrada: null,
    tolerancia_hasta: null,
    dias_laborables: null,
    desde: '2025-03-01',
    hasta: null,
    estado: 'activa',
  },
  {
    id: 'per-03',
    nombre_mostrar: 'Diego Salazar',
    nombre_corto: 'Diego',
    nombre_huellero: 'SALAZAR/DIEGO',
    codigo_huellero: '103',
    perfil_id: 'prof-03',
    area: 'soporte_tecnico',
    equipo_tecnico: true,
    hora_entrada: null,
    tolerancia_hasta: null,
    dias_laborables: null,
    desde: '2025-05-15',
    hasta: null,
    estado: 'activa',
  },
  {
    id: 'per-04',
    nombre_mostrar: 'Camila Vega',
    nombre_corto: 'Camila',
    nombre_huellero: 'VEGA/CAMILA',
    codigo_huellero: '104',
    perfil_id: 'prof-04',
    area: 'soporte_tecnico',
    equipo_tecnico: true,
    hora_entrada: null,
    tolerancia_hasta: null,
    dias_laborables: null,
    desde: '2025-07-01',
    hasta: null,
    estado: 'activa',
  },
  {
    id: 'per-05',
    nombre_mostrar: 'Renzo Castillo',
    nombre_corto: 'Renzo',
    nombre_huellero: 'CASTILLO/RENZO',
    codigo_huellero: '105',
    perfil_id: 'prof-05',
    area: 'soporte_tecnico',
    equipo_tecnico: true,
    hora_entrada: null,
    tolerancia_hasta: null,
    dias_laborables: null,
    desde: '2025-09-01',
    hasta: null,
    estado: 'activa',
  },
  {
    id: 'per-06',
    nombre_mostrar: 'Ana Torres',
    nombre_corto: 'Ana',
    nombre_huellero: 'TORRES/ANA',
    codigo_huellero: '201',
    perfil_id: null,
    area: 'administracion',
    equipo_tecnico: false,
    hora_entrada: null,
    tolerancia_hasta: null,
    dias_laborables: null,
    desde: '2025-01-15',
    hasta: null,
    estado: 'activa',
  },
  {
    id: 'per-07',
    nombre_mostrar: 'Valeria Mendoza',
    nombre_corto: 'Valeria',
    nombre_huellero: 'MENDOZA/VALERIA',
    codigo_huellero: '202',
    perfil_id: null,
    area: 'ventas',
    equipo_tecnico: false,
    hora_entrada: null,
    tolerancia_hasta: null,
    dias_laborables: null,
    desde: '2025-02-01',
    hasta: null,
    estado: 'activa',
  },
  {
    id: 'per-08',
    nombre_mostrar: 'Jorge Herrera',
    nombre_corto: 'Jorge',
    nombre_huellero: 'HERRERA/JORGE',
    codigo_huellero: '203',
    perfil_id: null,
    area: 'ventas',
    equipo_tecnico: false,
    hora_entrada: null,
    tolerancia_hasta: null,
    dias_laborables: null,
    desde: '2025-04-01',
    hasta: null,
    estado: 'activa',
  },
  {
    id: 'per-09',
    nombre_mostrar: 'Sofía Morales',
    nombre_corto: 'Sofía',
    nombre_huellero: 'MORALES/SOFIA',
    codigo_huellero: '204',
    perfil_id: null,
    area: 'administracion',
    equipo_tecnico: false,
    hora_entrada: null,
    tolerancia_hasta: null,
    dias_laborables: null,
    desde: '2025-06-01',
    hasta: null,
    estado: 'activa',
  },
  {
    id: 'per-10',
    nombre_mostrar: 'Bruno Navarro',
    nombre_corto: 'Bruno',
    nombre_huellero: 'NAVARRO/BRUNO',
    codigo_huellero: '205',
    perfil_id: null,
    area: 'ventas',
    equipo_tecnico: false,
    hora_entrada: null,
    tolerancia_hasta: null,
    dias_laborables: null,
    desde: '2025-08-01',
    hasta: null,
    estado: 'activa',
  },
  {
    id: 'per-11',
    nombre_mostrar: 'Lucía Cárdenas',
    nombre_corto: 'Lucía',
    nombre_huellero: 'CARDENAS/LUCIA',
    codigo_huellero: '206',
    perfil_id: null,
    area: 'administracion',
    equipo_tecnico: false,
    hora_entrada: null,
    tolerancia_hasta: null,
    dias_laborables: null,
    desde: '2025-08-15',
    hasta: null,
    estado: 'activa',
  },
  {
    id: 'per-12',
    nombre_mostrar: 'Gabriel Ríos',
    nombre_corto: 'Gabriel',
    nombre_huellero: 'RIOS/GABRIEL',
    codigo_huellero: '207',
    perfil_id: null,
    area: 'otra',
    equipo_tecnico: false,
    hora_entrada: null,
    tolerancia_hasta: null,
    dias_laborables: null,
    desde: '2025-10-01',
    hasta: null,
    estado: 'activa',
  },
  {
    id: 'per-13',
    nombre_mostrar: 'Rosa Quispe',
    nombre_corto: 'Rosa',
    nombre_huellero: 'QUISPE/ROSA',
    codigo_huellero: '208',
    perfil_id: null,
    area: 'administracion',
    equipo_tecnico: false,
    hora_entrada: null,
    tolerancia_hasta: null,
    dias_laborables: null,
    desde: '2025-10-15',
    hasta: null,
    estado: 'activa',
  },
  // 2 personas por revisar (no aparecen en TV hasta ser confirmadas en /admin)
  {
    id: 'per-14',
    nombre_mostrar: 'Martín Campos',
    nombre_corto: 'Martín',
    nombre_huellero: 'CAMPOS/MARTIN',
    codigo_huellero: '301',
    perfil_id: null,
    area: 'por_confirmar',
    equipo_tecnico: false,
    hora_entrada: null,
    tolerancia_hasta: null,
    dias_laborables: null,
    desde: '2026-11-20',
    hasta: null,
    estado: 'por_revisar',
  },
  {
    id: 'per-15',
    nombre_mostrar: 'Elena Lozano',
    nombre_corto: 'Elena',
    nombre_huellero: 'LOZANO/ELENA',
    codigo_huellero: '302',
    perfil_id: null,
    area: 'por_confirmar',
    equipo_tecnico: false,
    hora_entrada: null,
    tolerancia_hasta: null,
    dias_laborables: null,
    desde: '2026-11-25',
    hasta: null,
    estado: 'por_revisar',
  },
];

/** Genera 5 semanas completas de marcaciones ficticias cubriendo casos límite */
export function buildInitialSprint2Dataset(todayISO: string = limaTodayKey()): SimonModuleDataset {
  const currentMonday = mondayOfWeek(todayISO);
  // Generamos 5 semanas hacia atrás desde la semana actual
  const startMonday = addDaysISO(currentMonday, -28);

  const marcaciones: SimonMarcacion[] = [];
  const novedades: SimonNovedad[] = [];

  const activeIds = BASE_PERSONAS.filter((p) => p.estado === 'activa').map((p) => p.id);

  // Perfiles de puntualidad determinísticos para que la evolución mensual sea rica y realista
  const tardyPattern: Record<string, (weekIdx: number, dayIdx: number) => string | null> = {
    'per-01': (w, d) => {
      if (w === 0 && (d === 1 || d === 3 || d === 4)) return '08:57:00';
      if (w === 1 && (d === 2 || d === 4)) return '08:53:00';
      if (w === 2 && d === 1) return '08:52:00';
      if (w === 3 && d === 1) return '08:57:00'; // +12 min en semana pasada
      return '08:34:00';
    },
    'per-02': (w, d) => {
      if (w === 0 && (d === 0 || d === 2)) return '08:54:00';
      if (w === 1 && (d === 1 || d === 3)) return '08:55:00';
      if (w === 2 && d === 2) return '08:53:00';
      if (w === 3 && d === 2) return '08:53:00'; // +8 min
      return '08:38:00';
    },
    'per-03': (w, d) => {
      if (w === 2 && d === 4) return '08:51:00'; // caso límite 08:51 -> +6 min
      if (w === 3 && d === 4) return '08:51:00';
      if (w === 4 && d === 0) return '08:54:00';
      return '08:40:00';
    },
    'per-04': (w, d) => {
      if (w === 0 && d === 1) return '08:56:00';
      if (w === 1 && d === 0) return '08:52:00';
      if (w === 3 && d === 5) return '08:54:00';
      return '08:42:00';
    },
    'per-05': (w, d) => {
      if (w === 0 && d === 0) return '08:55:00';
      if (w === 1 && d === 2) return '08:58:00';
      if (w === 2 && (d === 1 || d === 4)) return '09:02:00';
      if (w === 3 && (d === 1 || d === 4)) return '08:55:00';
      if (w === 4 && d === 1) return '08:59:00';
      return '08:44:00';
    },
    'per-06': (w, d) => {
      if (w === 3 && d === 4) return '08:51:00';
      if (w === 4 && d === 3) return '08:51:00'; // 08:51 exacto hoy/semana
      return '08:36:00';
    },
    'per-07': (w, d) => {
      if (w === 1 && d === 3) return '08:52:00';
      return '08:41:00'; // 100% estable en varias semanas
    },
    'per-08': (w, d) => {
      if (w === 0 && (d === 0 || d === 2 || d === 4)) return '08:59:00';
      if (w === 1 && (d === 1 || d === 3)) return '08:55:00';
      if (w === 2 && d === 2) return '08:52:00';
      if (w === 3 && d === 3) return '08:51:00';
      return '08:43:00';
    },
    'per-09': (w, d) => {
      if (w === 0 && d === 2) return '08:53:00';
      if (w === 1 && d === 2) return '08:53:00';
      if (w === 2 && d === 2) return '08:53:00';
      if (w === 3 && d === 2) return '08:52:00';
      return '08:45:00';
    },
    'per-10': (w, d) => {
      if (w === 2 && d === 1) return '08:56:00';
      if (w === 3 && d === 1) return '08:56:00';
      if (w === 4 && d === 2) return '09:15:00';
      return '08:47:00';
    },
    'per-11': (w, d) => {
      if (w === 0 && d === 4) return '08:52:00';
      if (w === 3 && d === 3) return '08:53:00';
      return '08:48:00';
    },
    'per-12': (w, d) => {
      if (w === 0 && d === 0) return '08:55:00';
      if (w === 1 && d === 1) return '08:54:00';
      if (w === 2 && (d === 0 || d === 3)) return '08:57:00';
      if (w === 3 && (d === 0 || d === 2 || d === 4)) return '09:05:00';
      if (w === 4 && d === 3) return '10:08:00'; // +83 min caso límite
      return '08:50:59'; // caso límite 08:50:59 -> a tiempo!
    },
    'per-13': (w, d) => {
      // Semana 2 sin registro para demostrar corte en línea mensual
      if (w === 2) return null;
      if (w === 0 && d === 1) return '08:53:00';
      return '08:39:00';
    },
  };

  let punchCounter = 1;
  for (let w = 0; w < 5; w++) {
    const weekMon = addDaysISO(startMonday, w * 7);
    for (let d = 0; d < 6; d++) {
      const fecha = addDaysISO(weekMon, d);
      if (fecha > todayISO) continue;

      for (const pid of activeIds) {
        // Caso límite: per-11 sin registro el miércoles de la semana pasada
        if (w === 3 && d === 2 && pid === 'per-11') continue;
        // Caso límite: per-10 con falta el jueves de la semana pasada
        if (w === 3 && d === 3 && pid === 'per-10') continue;
        // Caso límite: per-13 de vacaciones hoy
        if (fecha === todayISO && pid === 'per-13') continue;
        // Caso límite: per-11 sin marcación hoy
        if (fecha === todayISO && pid === 'per-11') continue;

        const fn = tardyPattern[pid];
        const hora = fn ? fn(w, d) : '08:42:00';
        if (!hora) continue;

        marcaciones.push({
          id: `mar-init-${punchCounter++}`,
          persona_id: pid,
          fecha,
          hora,
          origen: 'huellero',
          importacion_id: null,
        });
      }
    }
  }

  // Novedades representativas de cada tipo
  const lastWeekMon = addDaysISO(currentMonday, -7);
  novedades.push(
    {
      id: 'nov-01',
      persona_id: 'per-10',
      tipo: 'falta',
      desde: addDaysISO(lastWeekMon, 3),
      hasta: addDaysISO(lastWeekMon, 3),
      hora_llegada: null,
      hora_limite: null,
    },
    {
      id: 'nov-02',
      persona_id: 'per-09',
      tipo: 'permiso',
      desde: addDaysISO(lastWeekMon, 4),
      hasta: addDaysISO(lastWeekMon, 4),
      hora_llegada: null,
      hora_limite: null,
    },
    {
      id: 'nov-03',
      persona_id: 'per-13',
      tipo: 'vacaciones',
      desde: todayISO,
      hasta: addDaysISO(todayISO, 2),
      hora_llegada: null,
      hora_limite: null,
    },
    {
      id: 'nov-04',
      persona_id: 'per-02',
      tipo: 'ingreso_en_cliente',
      desde: todayISO,
      hasta: todayISO,
      hora_llegada: '09:20',
      hora_limite: '09:30',
    },
  );

  const yesterdayISO = addDaysISO(todayISO, -1);

  const servicios: SimonServicioManual[] = [
    {
      id: 'srv-01',
      origen: 'manual',
      numero_orden: 'OS-2026-0152',
      fecha: todayISO,
      hora: '08:00',
      cliente_id: null,
      cliente_texto: 'Textiles Andinos S.A.C.',
      atencion: 'visita',
      tipo_servicio: 'Mantenimiento general',
      maquina: 'DTF',
      tecnico_id: 'per-01',
      acompanante_id: 'per-02',
      prioridad: 'urgente',
      estado: 'atendiendo',
      motivo_espera: null,
      posventa_pendiente: false,
    },
    {
      id: 'srv-02',
      origen: 'rptech',
      numero_orden: 'OS-2026-0153',
      fecha: todayISO,
      hora: '08:30',
      cliente_id: null,
      cliente_texto: 'Estampados Lucero S.R.L.',
      atencion: 'visita',
      tipo_servicio: 'Inspección y diagnóstico',
      maquina: 'UV',
      tecnico_id: 'per-02',
      acompanante_id: null,
      prioridad: 'normal',
      estado: 'programado',
      motivo_espera: null,
      posventa_pendiente: false,
    },
    {
      id: 'srv-03',
      origen: 'rptech',
      numero_orden: 'OS-2026-0154',
      fecha: todayISO,
      hora: '09:00',
      cliente_id: null,
      cliente_texto: 'Gráfica Horizonte E.I.R.L.',
      atencion: 'remoto',
      tipo_servicio: 'Perfilación de color',
      maquina: 'Sublimación',
      tecnico_id: 'per-03',
      acompanante_id: null,
      prioridad: 'normal',
      estado: 'atendiendo',
      motivo_espera: null,
      posventa_pendiente: false,
    },
    {
      id: 'srv-04',
      origen: 'manual',
      numero_orden: null,
      fecha: todayISO,
      hora: '09:30',
      cliente_id: null,
      cliente_texto: 'Confecciones Pacífico S.A.',
      atencion: 'visita',
      tipo_servicio: 'Instalación',
      maquina: 'TX4',
      tecnico_id: 'per-04',
      acompanante_id: null,
      prioridad: 'normal',
      estado: 'programado',
      motivo_espera: null,
      posventa_pendiente: false,
    },
    {
      id: 'srv-05',
      origen: 'rptech',
      numero_orden: 'OS-2026-0155',
      fecha: todayISO,
      hora: null,
      cliente_id: null,
      cliente_texto: 'Sublimados Norte S.A.C.',
      atencion: 'local',
      tipo_servicio: 'Perfilación de color',
      maquina: 'DTF',
      tecnico_id: null,
      acompanante_id: null,
      prioridad: 'normal',
      estado: 'programado',
      motivo_espera: null,
      posventa_pendiente: false,
    },
    {
      id: 'srv-06',
      origen: 'manual',
      numero_orden: null,
      fecha: yesterdayISO,
      hora: null,
      cliente_id: null,
      cliente_texto: 'Impresiones Sol Naciente',
      atencion: 'visita',
      tipo_servicio: 'Mantenimiento general',
      maquina: 'Plotter Eco',
      tecnico_id: null,
      acompanante_id: null,
      prioridad: 'normal',
      estado: 'programado',
      motivo_espera: null,
      posventa_pendiente: false,
    },
    {
      id: 'srv-07',
      origen: 'rptech',
      numero_orden: 'OS-2026-0156',
      fecha: todayISO,
      hora: '10:30',
      cliente_id: null,
      cliente_texto: 'Bordados del Sur S.A.C.',
      atencion: 'visita',
      tipo_servicio: 'Entrenamiento técnico',
      maquina: 'DTF',
      tecnico_id: 'per-05',
      acompanante_id: null,
      prioridad: 'normal',
      estado: 'programado',
      motivo_espera: null,
      posventa_pendiente: false,
    },
    {
      id: 'srv-08',
      origen: 'rptech',
      numero_orden: 'OS-2026-0157',
      fecha: yesterdayISO,
      hora: null,
      cliente_id: null,
      cliente_texto: 'Taller Creativo Lima',
      atencion: 'local',
      tipo_servicio: 'Inspección y diagnóstico',
      maquina: 'Calandra',
      tecnico_id: 'per-01',
      acompanante_id: null,
      prioridad: 'normal',
      estado: 'en_espera',
      motivo_espera: 'Espera repuesto',
      posventa_pendiente: false,
    },
    {
      id: 'srv-09',
      origen: 'rptech',
      numero_orden: 'OS-2026-0158',
      fecha: todayISO,
      hora: '11:30',
      cliente_id: null,
      cliente_texto: 'Moda Urbana Perú S.A.C.',
      atencion: 'remoto',
      tipo_servicio: 'Perfilación de color',
      maquina: 'Sublimación',
      tecnico_id: 'per-03',
      acompanante_id: null,
      prioridad: 'normal',
      estado: 'programado',
      motivo_espera: null,
      posventa_pendiente: false,
    },
    {
      id: 'srv-10',
      origen: 'rptech',
      numero_orden: 'OS-2026-0159',
      fecha: todayISO,
      hora: '08:15',
      cliente_id: null,
      cliente_texto: 'Inversiones ColorPro S.A.C.',
      atencion: 'visita',
      tipo_servicio: 'Mantenimiento general',
      maquina: 'UV',
      tecnico_id: 'per-04',
      acompanante_id: null,
      prioridad: 'normal',
      estado: 'terminado',
      motivo_espera: null,
      posventa_pendiente: true,
    },
    // Casos atendidos de otro día con posventa pendiente: cuentan en por_llamar, no salen en lista
    {
      id: 'srv-11',
      origen: 'rptech',
      numero_orden: 'OS-2026-0140',
      fecha: yesterdayISO,
      hora: '15:00',
      cliente_id: null,
      cliente_texto: 'Estampados Lucero S.R.L.',
      atencion: 'visita',
      tipo_servicio: 'Instalación',
      maquina: 'DTF',
      tecnico_id: 'per-02',
      acompanante_id: null,
      prioridad: 'normal',
      estado: 'terminado',
      motivo_espera: null,
      posventa_pendiente: true,
    },
    {
      id: 'srv-12',
      origen: 'rptech',
      numero_orden: 'OS-2026-0141',
      fecha: yesterdayISO,
      hora: '16:30',
      cliente_id: null,
      cliente_texto: 'Gráfica Horizonte E.I.R.L.',
      atencion: 'remoto',
      tipo_servicio: 'Entrenamiento técnico',
      maquina: 'TX4',
      tecnico_id: 'per-05',
      acompanante_id: null,
      prioridad: 'normal',
      estado: 'terminado',
      motivo_espera: null,
      posventa_pendiente: true,
    },
    // Próximos servicios con fecha futura y por agendar (sin fecha)
    {
      id: 'srv-13',
      origen: 'manual',
      numero_orden: '#0018',
      fecha: addDaysISO(todayISO, 2),
      hora: '09:00',
      cliente_id: null,
      cliente_texto: 'Walser (Lima)',
      atencion: 'visita',
      tipo_servicio: 'Perfilación de color',
      maquina: 'DTF',
      tecnico_id: 'per-01',
      acompanante_id: null,
      prioridad: 'normal',
      estado: 'programado',
      motivo_espera: null,
      posventa_pendiente: false,
    },
    {
      id: 'srv-14',
      origen: 'manual',
      numero_orden: '#0019',
      fecha: addDaysISO(todayISO, 7),
      hora: '10:00',
      cliente_id: null,
      cliente_texto: 'Dávila (Ica)',
      atencion: 'visita',
      tipo_servicio: 'Mantenimiento general',
      maquina: 'TX4',
      tecnico_id: 'per-02',
      acompanante_id: null,
      prioridad: 'normal',
      estado: 'programado',
      motivo_espera: null,
      posventa_pendiente: false,
    },
    {
      id: 'srv-15',
      origen: 'manual',
      numero_orden: '#0021',
      fecha: addDaysISO(todayISO, 15),
      hora: null,
      cliente_id: null,
      cliente_texto: 'Liz (Huancayo)',
      atencion: 'visita',
      tipo_servicio: 'Inspección y diagnóstico',
      maquina: 'DTF',
      tecnico_id: null,
      acompanante_id: null,
      prioridad: 'normal',
      estado: 'programado',
      motivo_espera: null,
      posventa_pendiente: false,
    },
    {
      id: 'srv-16',
      origen: 'manual',
      numero_orden: '#0022',
      fecha: '',
      hora: null,
      cliente_id: null,
      cliente_texto: 'Pedro (Ica)',
      atencion: 'visita',
      tipo_servicio: 'Mantenimiento general',
      maquina: 'DTF',
      tecnico_id: null,
      acompanante_id: null,
      prioridad: 'normal',
      estado: 'programado',
      motivo_espera: null,
      posventa_pendiente: false,
    },
    {
      id: 'srv-17',
      origen: 'manual',
      numero_orden: '#0023',
      fecha: '',
      hora: null,
      cliente_id: null,
      cliente_texto: 'Textiles del Sol (Lima)',
      atencion: 'visita',
      tipo_servicio: 'Perfilación de color',
      maquina: 'Sublimación',
      tecnico_id: null,
      acompanante_id: null,
      prioridad: 'normal',
      estado: 'programado',
      motivo_espera: null,
      posventa_pendiente: false,
    },
  ];

  return {
    configuracion: DEFAULT_SIMON_CONFIG,
    personas: BASE_PERSONAS,
    marcaciones,
    novedades,
    servicios,
    importaciones: [],
  };
}
