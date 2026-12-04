import type {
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
}

/**
 * Adaptador RPC de Supabase para el módulo SIMON en RP-TECH (Contrato v1).
 * Se activa cuando NEXT_PUBLIC_DATA_SOURCE=supabase y Supabase está configurado.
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
    const { data, error } = await client.rpc('simon_vista_programacion', {
      p_pantalla: pantalla,
      ...(fecha ? { p_fecha: fecha } : {}),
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
    pantalla: string,
    anio?: number,
    mes?: number,
  ): Promise<VistaPuntualidadMesResponse | null> {
    const client = this.getClient();
    if (!client) return null;
    const { data, error } = await client.rpc('simon_vista_puntualidad_mes', {
      p_pantalla: pantalla,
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
    const { data, error } = await client.rpc('simon_importar_marcaciones', {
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
}

export const supabaseModuleRepository = new SupabaseModuleRepository();
