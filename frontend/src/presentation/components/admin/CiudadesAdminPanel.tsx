'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import type { ServiceItem, ServiceState } from '../../../domain/models';
import { listServices } from '../../../infrastructure/supabase/servicesApi';
import {
  createCiudadRemote,
  deleteCiudadRemote,
  listCiudadesRemote,
  toggleCiudadRemote,
  type RptechCiudadRow,
} from '../../../infrastructure/supabase/rptechScreenApi';
import { isSupabaseConfigured } from '../../../infrastructure/supabase/client';
import {
  addDaysISO,
  limaTodayKey,
  mondayOfWeek,
  splitClientCity,
} from '../../../infrastructure/mocks/sprint2/attendanceEngine';
import { AdminFormModal } from './AdminFormModal';

interface CiudadesAdminPanelProps {
  onNotify: (message: string) => void;
}

type PeriodFilter = 'todas' | 'hoy' | 'semana' | 'mes' | 'por_agendar';
type StateFilter = 'todos' | ServiceState;

interface CityStatsRow {
  cityName: string;
  catalogRow: RptechCiudadRow | null;
  total: number;
  programado: number;
  atendiendo: number;
  espera_repuesto: number;
  sin_tecnico: number;
  cotizar: number;
  terminado: number;
  urgentes: number;
}

const STATE_BARS: Array<{ key: keyof Pick<CityStatsRow, 'programado' | 'atendiendo' | 'espera_repuesto' | 'sin_tecnico' | 'cotizar' | 'terminado'>; label: string; color: string; dot: string }> = [
  { key: 'atendiendo', label: 'Atendiendo', color: 'bg-sky-500', dot: 'bg-sky-500' },
  { key: 'programado', label: 'Programado', color: 'bg-slate-400', dot: 'bg-slate-400' },
  { key: 'sin_tecnico', label: 'Sin técnico', color: 'bg-purple-500', dot: 'bg-purple-500' },
  { key: 'espera_repuesto', label: 'En espera', color: 'bg-amber-500', dot: 'bg-amber-500' },
  { key: 'cotizar', label: 'Por cotizar', color: 'bg-indigo-500', dot: 'bg-indigo-500' },
  { key: 'terminado', label: 'Finalizado', color: 'bg-emerald-500', dot: 'bg-emerald-500' },
];

const TABLE_PAGE_SIZE = 10;

function formatearNombreCiudad(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toLocaleUpperCase('es') + word.slice(1).toLocaleLowerCase('es'))
    .join(' ');
}

export function CiudadesAdminPanel({ onNotify }: CiudadesAdminPanelProps) {
  const [ciudades, setCiudades] = useState<RptechCiudadRow[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filtros globales del dashboard
  const [period, setPeriod] = useState<PeriodFilter>('todas');
  const [stateFilter, setStateFilter] = useState<StateFilter>('todos');
  const [cityFilter, setCityFilter] = useState<string>('todas');

  // Filtros propios de la tabla
  const [tableQuery, setTableQuery] = useState('');
  const [tableSort, setTableSort] = useState<'total_desc' | 'total_asc' | 'nombre_asc'>('total_desc');
  const [tablePage, setTablePage] = useState(1);

  // Modal nueva ciudad
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [savingCity, setSavingCity] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [citiesList, servicesList] = await Promise.all([
        listCiudadesRemote(),
        listServices(),
      ]);
      setCiudades(citiesList);
      setServices(servicesList);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las ciudades');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const today = limaTodayKey();

  const filteredServices = useMemo(() => {
    const mon = mondayOfWeek(today);
    const sun = addDaysISO(mon, 6);
    const monthPrefix = today.slice(0, 7);

    return services.filter((s) => {
      if (s.closed || s.cancelled) return false;
      const d = (s.serviceDate ?? '').trim();
      if (period === 'hoy' && d !== today) return false;
      if (period === 'semana' && (!d || d < mon || d > sun)) return false;
      if (period === 'mes' && (!d || !d.startsWith(monthPrefix))) return false;
      if (period === 'por_agendar' && Boolean(d)) return false;

      if (stateFilter !== 'todos' && s.state !== stateFilter) return false;

      if (cityFilter !== 'todas') {
        const c = splitClientCity(s.clientName).city || 'Sin ciudad';
        if (c !== cityFilter) return false;
      }
      return true;
    });
  }, [services, period, stateFilter, cityFilter, today]);

  const statsRows = useMemo<CityStatsRow[]>(() => {
    const map = new Map<string, CityStatsRow>();

    const ensureRow = (name: string, catalogRow: RptechCiudadRow | null): CityStatsRow => {
      const existing = map.get(name);
      if (existing) {
        if (!existing.catalogRow && catalogRow) existing.catalogRow = catalogRow;
        return existing;
      }
      const created: CityStatsRow = {
        cityName: name,
        catalogRow,
        total: 0,
        programado: 0,
        atendiendo: 0,
        espera_repuesto: 0,
        sin_tecnico: 0,
        cotizar: 0,
        terminado: 0,
        urgentes: 0,
      };
      map.set(name, created);
      return created;
    };

    for (const c of ciudades) {
      if (cityFilter === 'todas' || cityFilter === c.nombre) {
        ensureRow(c.nombre, c);
      }
    }

    for (const s of filteredServices) {
      const cityName = splitClientCity(s.clientName).city || 'Sin ciudad';
      const catalogMatch = ciudades.find((c) => c.nombre.toLowerCase() === cityName.toLowerCase()) ?? null;
      const row = ensureRow(catalogMatch?.nombre ?? cityName, catalogMatch);
      row.total += 1;
      if (s.priority === 'urgente') row.urgentes += 1;
      if (s.state === 'programado') row.programado += 1;
      else if (s.state === 'atendiendo') row.atendiendo += 1;
      else if (s.state === 'espera_repuesto') row.espera_repuesto += 1;
      else if (s.state === 'sin_tecnico') row.sin_tecnico += 1;
      else if (s.state === 'cotizar') row.cotizar += 1;
      else if (s.state === 'terminado') row.terminado += 1;
    }

    return Array.from(map.values()).sort((a, b) => b.total - a.total || a.cityName.localeCompare(b.cityName, 'es'));
  }, [ciudades, filteredServices, cityFilter]);

  const totalFilteredServices = filteredServices.length;
  const totalUrgentServices = filteredServices.filter((s) => s.priority === 'urgente').length;
  const activeCatalogCities = ciudades.filter((c) => c.activo).length;

  const rankedRealCities = statsRows.filter((r) => r.cityName !== 'Sin ciudad');
  const topCity = rankedRealCities[0] ?? null;
  const bottomCity =
    rankedRealCities.length > 1
      ? [...rankedRealCities].sort((a, b) => a.total - b.total || a.cityName.localeCompare(b.cityName, 'es'))[0]
      : null;

  const maxCityCount = Math.max(1, ...statsRows.map((r) => r.total));

  const tableRows = useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    const filtered = statsRows.filter((r) => !q || r.cityName.toLowerCase().includes(q));
    return [...filtered].sort((a, b) => {
      if (tableSort === 'total_desc') return b.total - a.total || a.cityName.localeCompare(b.cityName, 'es');
      if (tableSort === 'total_asc') return a.total - b.total || a.cityName.localeCompare(b.cityName, 'es');
      return a.cityName.localeCompare(b.cityName, 'es');
    });
  }, [statsRows, tableQuery, tableSort]);

  const totalTablePages = Math.max(1, Math.ceil(tableRows.length / TABLE_PAGE_SIZE));
  const safeTablePage = Math.min(tablePage, totalTablePages);
  const pagedTableRows = tableRows.slice(
    (safeTablePage - 1) * TABLE_PAGE_SIZE,
    safeTablePage * TABLE_PAGE_SIZE,
  );

  useEffect(() => {
    setTablePage(1);
  }, [period, stateFilter, cityFilter, tableQuery, tableSort]);

  const handleCreateCity = async (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = formatearNombreCiudad(newName);
    if (!formatted || savingCity) return;
    setSavingCity(true);
    try {
      await createCiudadRemote({
        nombre: formatted,
        orden: 100,
        pide_distrito: false,
      });
      setNewName('');
      setModalOpen(false);
      onNotify(`Ciudad agregada: ${formatted}`);
      await reload();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'No se pudo agregar la ciudad';
      setError(msg);
      onNotify(`Error: ${msg}`);
    } finally {
      setSavingCity(false);
    }
  };

  const handleToggleCity = async (row: RptechCiudadRow) => {
    try {
      await toggleCiudadRemote(row.id, !row.activo);
      onNotify(`${row.nombre} marcada como ${!row.activo ? 'activa' : 'inactiva'}`);
      await reload();
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : 'No se pudo actualizar la ciudad');
    }
  };

  const handleDeleteCity = async (row: RptechCiudadRow) => {
    if (!window.confirm(`¿Eliminar la ciudad "${row.nombre}" del catálogo?`)) return;
    try {
      await deleteCiudadRemote(row.id);
      onNotify(`Ciudad eliminada: ${row.nombre}`);
      await reload();
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : 'No se pudo eliminar la ciudad');
    }
  };

  const allCityNames = useMemo(() => {
    const set = new Set<string>(ciudades.map((c) => c.nombre));
    for (const s of services) {
      const c = splitClientCity(s.clientName).city;
      if (c) set.add(c);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [ciudades, services]);

  return (
    <div className="space-y-5">
      {/* Franja superior KPIs */}
      <div className="py-1 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[#E6007E]" />
            <span>Dashboard de Ciudades y Servicios</span>
          </h2>
          {isSupabaseConfigured && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6007E] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#C9006E]"
            >
              <Plus className="h-3.5 w-3.5" /> Nueva ciudad
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-0 lg:divide-x divide-slate-200/80">
          <div className="lg:pr-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-[#E6007E]">
              <MapPin className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Ciudades activas
              </span>
              <p className="text-base sm:text-lg font-semibold text-slate-900 leading-tight tabular-nums">
                {activeCatalogCities}
              </p>
              <span className="text-xs text-slate-500 block">
                {ciudades.length} registradas en catálogo
              </span>
            </div>
          </div>

          <div className="lg:px-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-emerald-600">
              <TrendingUp className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Más servicios
              </span>
              <p className="text-base sm:text-lg font-semibold text-slate-900 leading-tight truncate">
                {topCity ? topCity.cityName : '—'}
              </p>
              <span className="text-xs text-slate-500 block tabular-nums">
                {topCity ? `${topCity.total} servicios` : 'Sin datos'}
              </span>
            </div>
          </div>

          <div className="lg:px-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-amber-600">
              <TrendingDown className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Menos servicios
              </span>
              <p className="text-base sm:text-lg font-semibold text-slate-900 leading-tight truncate">
                {bottomCity ? bottomCity.cityName : '—'}
              </p>
              <span className="text-xs text-slate-500 block tabular-nums">
                {bottomCity ? `${bottomCity.total} servicios` : 'Agrega más ciudades'}
              </span>
            </div>
          </div>

          <div className="lg:pl-5 flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-blue-600">
              <BarChart3 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] text-slate-400 uppercase font-medium block">
                Servicios filtrados
              </span>
              <p className="text-base sm:text-lg font-semibold text-slate-900 leading-tight tabular-nums">
                {totalFilteredServices}
              </p>
              <span className="text-xs text-slate-500 block tabular-nums">
                {totalUrgentServices} urgentes
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filtros globales del dashboard */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-500">Período:</span>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as PeriodFilter)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-800"
          >
            <option value="todas">Todas las fechas</option>
            <option value="hoy">Hoy</option>
            <option value="semana">Esta semana</option>
            <option value="mes">Este mes</option>
            <option value="por_agendar">Por agendar (sin fecha)</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-500">Estado:</span>
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value as StateFilter)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-800"
          >
            <option value="todos">Todos los estados</option>
            <option value="programado">Programado</option>
            <option value="atendiendo">Atendiendo</option>
            <option value="espera_repuesto">En espera</option>
            <option value="sin_tecnico">Sin técnico</option>
            <option value="cotizar">Por cotizar</option>
            <option value="terminado">Finalizado</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-500">Ciudad:</span>
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-800"
          >
            <option value="todas">Todas</option>
            {allCityNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
            <option value="Sin ciudad">Sin ciudad asignada</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Gráficas estadísticas (misma altura, máx. ~5 ciudades visibles + scroll suave) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
        {/* Gráfica 1: Volumen total de servicios por ciudad */}
        <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Servicios por ciudad</h3>
            <p className="text-xs text-slate-500">
              Ranking de ciudades con mayor y menor volumen según los filtros activos.
            </p>
          </div>
          {loading ? (
            <p className="text-xs text-slate-400">Cargando estadísticas…</p>
          ) : statsRows.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Sin datos para mostrar.</p>
          ) : (
            <div className="max-h-[245px] flex-1 space-y-3 overflow-y-auto scroll-smooth pr-1">
              {statsRows.map((row) => {
                const widthPct = Math.max(row.total > 0 ? 6 : 0, Math.round((row.total / maxCityCount) * 100));
                const sharePct =
                  totalFilteredServices > 0
                    ? Math.round((row.total / totalFilteredServices) * 100)
                    : 0;
                return (
                  <div key={row.cityName} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">{row.cityName}</span>
                      <span className="font-mono font-bold text-slate-600 tabular-nums">
                        {row.total} ({sharePct}%)
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#E6007E] to-pink-400 transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Gráfica 2: Distribución por estado por ciudad */}
        <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Servicios por estado en cada ciudad
              </h3>
              <p className="text-xs text-slate-500">
                Proporción de estados dentro de cada ciudad.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 text-[11px] font-semibold text-slate-600">
            {STATE_BARS.map((st) => (
              <span key={st.key} className="inline-flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${st.dot}`} />
                {st.label}
              </span>
            ))}
          </div>

          {loading ? (
            <p className="text-xs text-slate-400">Cargando estadísticas…</p>
          ) : statsRows.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Sin datos para mostrar.</p>
          ) : (
            <div className="max-h-[245px] flex-1 space-y-3 overflow-y-auto scroll-smooth pr-1">
              {statsRows.map((row) => (
                <div key={row.cityName} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{row.cityName}</span>
                    <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                      {row.total} total
                    </span>
                  </div>
                  <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
                    {row.total > 0 &&
                      STATE_BARS.map((st) => {
                        const count = row[st.key];
                        if (count <= 0) return null;
                        const pct = (count / row.total) * 100;
                        return (
                          <div
                            key={st.key}
                            title={`${st.label}: ${count}`}
                            className={`${st.color} h-full transition-all duration-300`}
                            style={{ width: `${pct}%` }}
                          />
                        );
                      })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tabla detallada con buscador y ordenamiento propio */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Detalle por ciudad</h3>
            <p className="text-xs text-slate-500">
              Catálogo de ciudades de RP-TECH y conteo exacto de servicios por estado.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={tableQuery}
                onChange={(e) => setTableQuery(e.target.value)}
                placeholder="Buscar ciudad..."
                className="rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs font-semibold text-slate-800"
              />
            </div>
            <select
              value={tableSort}
              onChange={(e) => setTableSort(e.target.value as typeof tableSort)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="total_desc">Mayor a menor servicios</option>
              <option value="total_asc">Menor a mayor servicios</option>
              <option value="nombre_asc">Nombre (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-left text-[11px] font-extrabold uppercase text-slate-500">
              <tr>
                <th className="px-3.5 py-2.5">Ciudad</th>
                <th className="px-2.5 py-2.5 text-center">Total</th>
                <th className="px-2.5 py-2.5 text-center">Programado</th>
                <th className="px-2.5 py-2.5 text-center">Atendiendo</th>
                <th className="px-2.5 py-2.5 text-center">En espera</th>
                <th className="px-2.5 py-2.5 text-center">Sin técnico</th>
                <th className="px-2.5 py-2.5 text-center">Finalizado</th>
                <th className="px-2.5 py-2.5 text-center">Urgentes</th>
                <th className="px-3 py-2.5 text-center">Catálogo</th>
                <th className="px-3 py-2.5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {pagedTableRows.map((row) => (
                <tr key={row.cityName} className="hover:bg-slate-50/70">
                  <td className="px-3.5 py-2.5 font-bold text-slate-900">{row.cityName}</td>
                  <td className="px-2.5 py-2.5 text-center font-extrabold tabular-nums text-slate-900">
                    {row.total}
                  </td>
                  <td className="px-2.5 py-2.5 text-center tabular-nums text-slate-600">
                    {row.programado}
                  </td>
                  <td className="px-2.5 py-2.5 text-center font-semibold tabular-nums text-sky-700">
                    {row.atendiendo}
                  </td>
                  <td className="px-2.5 py-2.5 text-center font-semibold tabular-nums text-amber-700">
                    {row.espera_repuesto}
                  </td>
                  <td className="px-2.5 py-2.5 text-center font-semibold tabular-nums text-purple-700">
                    {row.sin_tecnico}
                  </td>
                  <td className="px-2.5 py-2.5 text-center font-semibold tabular-nums text-emerald-700">
                    {row.terminado}
                  </td>
                  <td className="px-2.5 py-2.5 text-center font-semibold tabular-nums text-red-600">
                    {row.urgentes}
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    {row.catalogRow ? (
                      <button
                        type="button"
                        onClick={() => void handleToggleCity(row.catalogRow!)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                          row.catalogRow.activo
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-slate-100 text-slate-500'
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {row.catalogRow.activo ? 'Activa' : 'Inactiva'}
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {row.catalogRow && row.total === 0 ? (
                      <button
                        type="button"
                        onClick={() => void handleDeleteCity(row.catalogRow!)}
                        title="Eliminar ciudad"
                        className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Paginación de 10 en 10 */}
        {tableRows.length > TABLE_PAGE_SIZE && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
            <span className="font-semibold text-slate-500 tabular-nums">
              Mostrando {(safeTablePage - 1) * TABLE_PAGE_SIZE + 1}–
              {Math.min(safeTablePage * TABLE_PAGE_SIZE, tableRows.length)} de {tableRows.length}{' '}
              ciudades
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safeTablePage <= 1}
                onClick={() => setTablePage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Anterior
              </button>
              <span className="px-2 font-bold text-slate-700 tabular-nums">
                {safeTablePage} / {totalTablePages}
              </span>
              <button
                type="button"
                disabled={safeTablePage >= totalTablePages}
                onClick={() => setTablePage((p) => Math.min(totalTablePages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Siguiente <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal para agregar ciudad */}
      <AdminFormModal open={modalOpen} onClose={() => setModalOpen(false)} maxWidthClass="max-w-md">
        <form onSubmit={(e) => void handleCreateCity(e)} className="divide-y divide-slate-100">
          <div className="flex items-center justify-between gap-3 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E6007E]/10 text-[#E6007E]">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Nueva ciudad</h3>
                <p className="text-xs text-slate-500">Se agregará al catálogo de RP-TECH.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Cerrar"
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="px-6 py-5 text-xs">
            <label htmlFor="new-city-name" className="mb-1.5 block font-bold text-slate-700">
              Nombre de la ciudad <span className="text-[#E6007E]">*</span>
            </label>
            <input
              id="new-city-name"
              type="text"
              autoFocus
              required
              placeholder="Ej. Arequipa, Santa Anita, Trujillo..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-[#E6007E] focus:ring-2 focus:ring-[#E6007E]/20"
            />
            {newName.trim() && (
              <p className="mt-2 text-[11px] text-slate-500">
                Se guardará como:{' '}
                <strong className="text-slate-800">{formatearNombreCiudad(newName)}</strong>
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 bg-slate-50/80 px-6 py-4 rounded-b-2xl">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingCity}
              className="rounded-xl bg-[#E6007E] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#C9006E] disabled:opacity-50"
            >
              {savingCity ? 'Guardando...' : 'Guardar ciudad'}
            </button>
          </div>
        </form>
      </AdminFormModal>
    </div>
  );
}
