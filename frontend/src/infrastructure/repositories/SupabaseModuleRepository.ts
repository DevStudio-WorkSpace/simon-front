import type {
  CompararFuentesResponse,
  ImportacionFilaInput,
  ImportacionMarcacionesResponse,
  OrdenPantallaResponse,
  SimonVistaCodigo,
  VistaProgramacionResponse,
  VistaPuntualidadDiaResponse,
  VistaPuntualidadMesResponse,
  VistaPuntualidadSemanaResponse,
} from '../../domain/models/sprint2';
import { getSupabase, isSupabaseConfigured } from '../supabase/client';

export interface ISimonModuleRepository {
  getVistaProgramacion(pantalla: string, fecha?: string): Promise<VistaProgramacionResponse | null>;
  getVistaPuntualidadDia(
    pantalla: string,
    fecha?: string,
  ): Promise<VistaPuntualidadDiaResponse | null>;
  getVistaPuntualidadSemana(
    pantalla: string,
    lunes?: string,
  ): Promise<VistaPuntualidadSemanaResponse | null>;
  getVistaPuntualidadMes(
    pantalla: string,
    anio?: number,
    mes?: number,
  ): Promise<VistaPuntualidadMesResponse | null>;
  importarMarcaciones(
    archivo: string,
    filas: ImportacionFilaInput[],
  ): Promise<ImportacionMarcacionesResponse | null>;
  enviarOrden(
    pantalla: string,
    accion: 'anterior' | 'siguiente' | 'pausa' | 'play' | 'ir_a',
    vista?: SimonVistaCodigo,
  ): Promise<OrdenPantallaResponse | null>;
  /** Ajusta tema o música de una pantalla en vivo vía RP-TECH (Realtime). */
  ajustarPantalla(
    pantalla: string,
    ajustes: {
      tema?: 'claro' | 'oscuro';
      musica_lista?: string | null;
      musica_sonando?: boolean;
      saltar?: boolean;
    },
  ): Promise<void>;
  /** Compara la programación de RP-TECH vs manuales para validar el cambio de monitor (T10). */
  compararFuentes(pantalla: string): Promise<CompararFuentesResponse | null>;
}

/**
 * Adaptador RPC de Supabase para el módulo SIMON en RP-TECH (Contrato v1.1).
 * Referencia: docs/guia-front-v1.md
 */
export class SupabaseModuleRepository implements ISimonModuleRepository {
  private getClient() {
    if (!isSupabaseConfigured) return null;
    return getSupabase();
  }

  async getVistaProgramacion(
    pantalla: string,
    fecha?: string,
  ): Promise<VistaProgramacionResponse | null> {
    const client = this.getClient();
    if (!client) return null;
    const fuente = process.env.NEXT_PUBLIC_SIMON_FUENTE?.trim();
    const { data, error } = await client.rpc('simon_vista_programacion', {
      p_pantalla: pantalla,
      ...(fecha ? { p_fecha: fecha } : {}),
      ...(fuente ? { p_fuente: fuente } : {}),
    });
    if (error) throw new Error(error.message);
    return (data as VistaProgramacionResponse) ?? null;
  }

  async getVistaPuntualidadDia(
    pantalla: string,
    fecha?: string,
  ): Promise<VistaPuntualidadDiaResponse | null> {
    const client = this.getClient();
    if (!client) return null;
    const { data, error } = await client.rpc('simon_vista_puntualidad_dia', {
      p_pantalla: pantalla,
      ...(fecha ? { p_fecha: fecha } : {}),
    });
    if (error) throw new Error(error.message);
    return (data as VistaPuntualidadDiaResponse) ?? null;
  }

  async getVistaPuntualidadSemana(
    pantalla: string,
    lunes?: string,
  ): Promise<VistaPuntualidadSemanaResponse | null> {
    const client = this.getClient();
    if (!client) return null;
    const { data, error } = await client.rpc('simon_vista_puntualidad_semana', {
      p_pantalla: pantalla,
      ...(lunes ? { p_lunes: lunes } : {}),
    });
    if (error) throw new Error(error.message);
    return (data as VistaPuntualidadSemanaResponse) ?? null;
  }

  async getVistaPuntualidadMes(
    _pantalla?: string,
    anio?: number,
    mes?: number,
  ): Promise<VistaPuntualidadMesResponse | null> {
    const client = this.getClient();
    if (!client) return null;
    // Contrato RP-TECH v1.1: simon_vista_puntualidad_mes NO recibe p_pantalla.
    const { data, error } = await client.rpc('simon_vista_puntualidad_mes', {
      ...(anio ? { p_anio: anio } : {}),
      ...(mes ? { p_mes: mes } : {}),
    });
    if (error) throw new Error(error.message);
    return (data as VistaPuntualidadMesResponse) ?? null;
  }

  async importarMarcaciones(
    archivo: string,
    filas: ImportacionFilaInput[],
  ): Promise<ImportacionMarcacionesResponse | null> {
    const client = this.getClient();
    if (!client) return null;
    // Contrato RP-TECH v1.1: la función se llama asistencia_importar_marcaciones.
    const { data, error } = await client.rpc('asistencia_importar_marcaciones', {
      p_archivo: archivo,
      p_filas: filas,
    });
    if (error) throw new Error(error.message);
    return (data as ImportacionMarcacionesResponse) ?? null;
  }

  async enviarOrden(
    pantalla: string,
    accion: 'anterior' | 'siguiente' | 'pausa' | 'play' | 'ir_a',
    vista?: SimonVistaCodigo,
  ): Promise<OrdenPantallaResponse | null> {
    const client = this.getClient();
    if (!client) return null;
    const { data, error } = await client.rpc('simon_orden', {
      p_pantalla: pantalla,
      p_accion: accion,
      p_vista: vista ?? null,
    });
    if (error) throw new Error(error.message);
    return (data as OrdenPantallaResponse) ?? null;
  }

  async ajustarPantalla(
    pantalla: string,
    ajustes: {
      tema?: 'claro' | 'oscuro';
      musica_lista?: string | null;
      musica_sonando?: boolean;
      saltar?: boolean;
    },
  ): Promise<void> {
    const client = this.getClient();
    if (!client) return;
    const { error } = await client.rpc('simon_ajustar_pantalla', {
      p_pantalla: pantalla,
      p_ajustes: ajustes,
    });
    if (error) throw new Error(error.message);
  }

  async compararFuentes(pantalla: string): Promise<CompararFuentesResponse | null> {
    const client = this.getClient();
    if (!client) return null;
    const { data, error } = await client.rpc('simon_comparar_fuentes', {
      p_pantalla: pantalla,
    });
    if (error) throw new Error(error.message);
    return (data as CompararFuentesResponse) ?? null;
  }
}

export const supabaseModuleRepository = new SupabaseModuleRepository();
