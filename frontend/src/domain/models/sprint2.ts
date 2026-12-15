/**
 * Sprint 2 — Contrato de las vistas v1 y modelo de datos del módulo SIMON en RP-TECH.
 * Referencia autoritativa: docs/contrato-vistas-simon.md y docs/SIMON.md
 */

export type SimonServicioEstado =
  'programado' | 'atendiendo' | 'en_espera' | 'sin_tecnico' | 'terminado' | 'cotizar';

export type SimonAtencionModalidad = 'visita' | 'remoto' | 'local';
export type SimonPrioridad = 'normal' | 'urgente' | 'critica' | 'alta' | 'media' | 'programada';
export type SimonPrioridadNivel = 'critica' | 'alta' | 'media' | 'programada';
export type SimonServicioOrigen = 'rptech' | 'manual';
export type SimonFuenteServicios = 'rptech' | 'manual' | 'ambas';

export type SimonAsistenciaEstado =
  'a_tiempo' | 'tardanza' | 'sin_registro' | 'falta' | 'no_aplica' | 'pendiente';

export type SimonEvolucionTipo = 'mejoro' | 'empeoro' | 'se_mantuvo' | 'sin_datos';

export type SimonNovedadTipo =
  'falta' | 'permiso' | 'vacaciones' | 'licencia' | 'feriado' | 'ingreso_en_cliente';

export type SimonPersonaEstado = 'activa' | 'por_revisar' | 'inactiva';
export type SimonArea = 'soporte_tecnico' | 'administracion' | 'ventas' | 'otra' | 'por_confirmar';

export type SimonMarcacionOrigen = 'huellero' | 'manual' | 'sinot';
export type SimonVistaCodigo =
  'programacion' | 'puntualidad_dia' | 'puntualidad_semana' | 'puntualidad_mes';

// ============================================================================
// 1. Contrato RPC: simon_vista_programacion
// ============================================================================

export interface ProgramacionIndicadores {
  servicios_hoy: number;
  urgentes: number;
  criticas?: number;
  atendiendo: number;
  sin_tecnico: number;
  por_llamar: number;
  por_cotizar?: number;
  espera_repuesto?: number;
  espera_respuesta?: number;
}

export interface ProgramacionServicioItem {
  n: number;
  origen: SimonServicioOrigen;
  numero_orden: string | null;
  cliente: string;
  ubicacion?: string | null;
  atencion: SimonAtencionModalidad;
  servicio: string;
  servicio_alias?: string | null;
  servicio_nombre?: string | null;
  maquina: string | null;
  tecnico: string | null;
  acompanante: string | null;
  fecha: string; // YYYY-MM-DD
  hora: string | null; // HH:MM
  prioridad: SimonPrioridad;
  prioridad_nivel?: SimonPrioridadNivel | null;
  estado: SimonServicioEstado;
  estado_codigo?: string | null;
  estado_texto?: string | null;
  motivo_espera: string | null;
}

export interface CompararFuentesItem {
  fecha: string | null;
  cliente: string;
  servicio: string | null;
  estado_texto: string | null;
  prioridad_nivel: string | null;
  diferencias?: Record<string, unknown> | string[];
}

export interface CompararFuentesResponse {
  fecha: string;
  iguales: boolean;
  resumen: {
    rptech: number;
    manuales: number;
    coinciden: number;
    solo_en_rptech: number;
    con_diferencias: number;
    faltan_en_rptech: number;
  };
  coinciden: CompararFuentesItem[];
  solo_en_rptech: CompararFuentesItem[];
  faltan_en_rptech: CompararFuentesItem[];
}

export interface VistaProgramacionResponse {
  fecha: string; // YYYY-MM-DD
  fuente: SimonFuenteServicios;
  indicadores: ProgramacionIndicadores;
  servicios: ProgramacionServicioItem[];
}

// ============================================================================
// 2. Contrato RPC: simon_vista_puntualidad_dia
// ============================================================================

export interface PuntualidadDiaResumen {
  a_tiempo: number;
  tardanzas: number;
  sin_registro: number;
  faltas: number;
  no_aplica: number;
  pendientes: number;
  personal: number;
}

export interface PuntualidadDiaPersona {
  orden: number;
  persona_id: string;
  nombre: string;
  equipo_tecnico: boolean;
  estado: SimonAsistenciaEstado;
  hora: string | null; // HH:MM
  minutos: number | null;
  en_cliente: boolean;
  motivo: string | null;
}

export interface PuntualidadDiaSemanaItem {
  fecha: string; // YYYY-MM-DD
  a_tiempo: number;
  ingresos: number;
  porcentaje: number | null;
}

export interface PuntualidadDiaEquipoItem {
  equipo: 'tecnico' | 'resto';
  a_tiempo: number;
  ingresos: number;
  porcentaje: number | null;
}

export interface VistaPuntualidadDiaResponse {
  fecha: string;
  hora_entrada: string; // HH:MM
  tolerancia_hasta: string; // HH:MM
  limite_pasado: boolean;
  resumen: PuntualidadDiaResumen;
  personas: PuntualidadDiaPersona[];
  semana: {
    desde: string;
    hasta: string;
    promedio: number | null;
    dias: PuntualidadDiaSemanaItem[];
  };
  equipos: PuntualidadDiaEquipoItem[];
  meta: string;
}

// ============================================================================
// 3. Contrato RPC: simon_vista_puntualidad_semana
// ============================================================================

export interface PuntualidadSemanaDiaMeta {
  fecha: string; // YYYY-MM-DD
  feriado: boolean;
}

export interface PuntualidadSemanaCelda {
  fecha: string;
  estado: SimonAsistenciaEstado;
  minutos?: number | null;
  motivo?: string | null;
}

export interface PuntualidadSemanaPersona {
  persona_id: string;
  nombre: string;
  equipo_tecnico: boolean;
  celdas: PuntualidadSemanaCelda[];
  a_tiempo: number;
  ingresos: number;
}

export interface VistaPuntualidadSemanaResponse {
  desde: string;
  hasta: string;
  dias: PuntualidadSemanaDiaMeta[];
  personas: PuntualidadSemanaPersona[];
}

// ============================================================================
// 4. Contrato RPC: simon_vista_puntualidad_mes
// ============================================================================

export interface PuntualidadMesSemanaMeta {
  desde: string;
  hasta: string;
  completa: boolean;
}

export interface PuntualidadMesPersona {
  persona_id: string;
  nombre: string;
  equipo_tecnico: boolean;
  porcentajes: Array<number | null>;
  evolucion: {
    tipo: SimonEvolucionTipo;
    pp: number | null;
  };
}

export interface VistaPuntualidadMesResponse {
  anio: number;
  mes: number; // 1..12
  periodo: 'cerrado' | 'parcial';
  al: string | null; // YYYY-MM-DD cuando es parcial
  semanas: PuntualidadMesSemanaMeta[];
  personas: PuntualidadMesPersona[];
}

// ============================================================================
// 5. Funciones de apoyo (Asistencia día, Importación, Órdenes)
// ============================================================================

export interface AsistenciaDiaRow {
  persona_id: string;
  fecha: string;
  estado: SimonAsistenciaEstado;
  hora_ingreso: string | null;
  minutos: number | null;
  en_cliente: boolean;
  motivo: string | null;
  contradiccion_falta?: boolean;
}

export interface ImportacionFilaInput {
  codigo: string;
  nombre: string;
  fecha: string; // YYYY-MM-DD
  hora: string; // HH:MM:SS o HH:MM
}

export interface ImportacionError {
  fila: number;
  motivo: string;
}

export interface ImportacionMarcacionesResponse {
  importacion_id: string;
  filas: number;
  insertadas: number;
  repetidas: number;
  personas_nuevas: number;
  errores: ImportacionError[];
}

export interface OrdenPantallaResponse {
  vista_actual: SimonVistaCodigo;
  en_pausa: boolean;
  pausa_hasta: string | null;
}

// ============================================================================
// 6. Entidades fuente del administrador (Nunca resultados calculados)
// ============================================================================

export interface SimonConfiguracion {
  hora_entrada: string; // "08:45"
  tolerancia_hasta: string; // "08:50"
  ingreso_hasta: string; // "12:00"
  dias_laborables: number[]; // 1=Lun .. 6=Sab
  limite_en_cliente: string; // "09:30"
  fuente_servicios: SimonFuenteServicios;
  nombres_servicio: Record<string, string>;
  meta_texto: string;
  minutos_pausa: number;
  /** Mes fijado para proyectar en TV en la vista Puntualidad mensual. null/undefined = Automático (mes actual). */
  mes_puntualidad_tv?: { anio: number; mes: number } | null;
  /** Semana (lunes YYYY-MM-DD) que proyecta la TV en Puntualidad semanal: la abierta en la grilla del admin. `segunda` ya no se usa. null/undefined = semana actual. */
  semanas_puntualidad_tv?: { primera?: string | null; segunda?: string | null } | null;
  /** URL embebida en el iframe de la pestaña Vistas de prueba en /admin. */
  url_vista_previa?: string;
}

export interface SimonPersona {
  id: string;
  nombre_mostrar: string;
  nombre_corto: string;
  nombre_huellero: string | null;
  codigo_huellero: string | null;
  perfil_id: string | null;
  area: SimonArea;
  equipo_tecnico: boolean;
  hora_entrada: string | null;
  tolerancia_hasta: string | null;
  dias_laborables: number[] | null;
  desde: string; // YYYY-MM-DD
  hasta: string | null;
  estado: SimonPersonaEstado;
}

export interface SimonMarcacion {
  id: string;
  persona_id: string;
  fecha: string; // YYYY-MM-DD
  hora: string; // HH:MM:SS
  origen: SimonMarcacionOrigen;
  importacion_id: string | null;
}

export interface SimonNovedad {
  id: string;
  persona_id: string | null; // null solo para feriado de toda la empresa
  tipo: SimonNovedadTipo;
  desde: string; // YYYY-MM-DD
  hasta: string; // YYYY-MM-DD
  hora_llegada: string | null; // HH:MM solo ingreso_en_cliente
  hora_limite: string | null; // HH:MM solo ingreso_en_cliente
}

export interface SimonServicioManual {
  id: string;
  origen: SimonServicioOrigen;
  numero_orden: string | null;
  fecha: string; // YYYY-MM-DD
  hora: string | null; // HH:MM
  cliente_id: string | null;
  cliente_texto: string;
  atencion: SimonAtencionModalidad;
  tipo_servicio: string;
  maquina: string | null;
  tecnico_id: string | null;
  acompanante_id: string | null;
  prioridad: SimonPrioridad;
  estado: Exclude<SimonServicioEstado, 'sin_tecnico'>;
  motivo_espera: string | null;
  posventa_pendiente: boolean;
  cerrado?: boolean;
  anulado?: boolean;
}

export interface SimonImportacionLog {
  id: string;
  archivo: string;
  fecha: string;
  filas: number;
  insertadas: number;
  repetidas: number;
  personas_nuevas: number;
}

export interface SimonModuleDataset {
  configuracion: SimonConfiguracion;
  personas: SimonPersona[];
  marcaciones: SimonMarcacion[];
  novedades: SimonNovedad[];
  servicios: SimonServicioManual[];
  importaciones: SimonImportacionLog[];
  /** Motivos opcionales registrados manualmente cuando una persona queda sin registro (clave: personaId|YYYY-MM-DD). */
  motivos_sin_registro?: Record<string, string>;
}
