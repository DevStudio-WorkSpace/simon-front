'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useScreenPlayerStore } from '../../application/store/screenPlayerStore';
import { useSimonModuleStore } from '../../application/store/simonModuleStore';
import { useAuthStore } from '../../application/store/authStore';
import { AdminLogin } from '../../presentation/components/admin/AdminLogin';
import { MusicControl } from '../../presentation/components/admin/MusicControl';
import { ServicesEditor } from '../../presentation/components/admin/ServicesEditor';
import { GoalEditor } from '../../presentation/components/admin/GoalEditor';
import { AnnouncementsEditor } from '../../presentation/components/admin/AnnouncementsEditor';
import { ActivitiesEditor } from '../../presentation/components/admin/ActivitiesEditor';
import { VistasPruebaPanel } from '../../presentation/components/admin/VistasPruebaPanel';
import { CiudadesAdminPanel } from '../../presentation/components/admin/CiudadesAdminPanel';
import { CompararPantallasPanel } from '../../presentation/components/admin/CompararPantallasPanel';
import { MarcacionesAdminForm } from '../../presentation/components/admin/sprint2/MarcacionesAdminForm';
import { PersonalAdminForm } from '../../presentation/components/admin/sprint2/PersonalAdminForm';
import { ImportacionHuelleroForm } from '../../presentation/components/admin/sprint2/ImportacionHuelleroForm';
import { ConfiguracionAdminForm } from '../../presentation/components/admin/sprint2/ConfiguracionAdminForm';
import { SimonSyncBanner } from '../../presentation/components/admin/sprint2/SimonSyncBanner';
import {
  Tv,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  LogOut,
  Clock,
  SlidersHorizontal,
  Eye,
  EyeOff,
  CheckCircle2,
  GripVertical,
  Sun,
  Moon,
  Palette,
  Menu,
  X,
  Users,
  FileSpreadsheet,
  Settings,
  Code,
  GitCompareArrows,
  MapPin,
  Target,
  Megaphone,
  ListTodo,
} from 'lucide-react';

export default function AdminPage() {
  const { isAuthenticated, user, logout, checkAuth } = useAuthStore();

  const {
    currentSlide,
    totalSlides,
    isPaused,
    secondsPerSlide,
    nextSlide,
    prevSlide,
    togglePause,
    goToSlide,
    goToViewId,
    viewsConfig,
    reorderViews,
    moveViewOrder,
    toggleViewActive,
    setGlobalSeconds,
    resetToDefaultViews,
    getActiveViews,
    getCurrentView,
    syncControl,
    initialize,
    theme,
    setTheme,
  } = useScreenPlayerStore();

  const [activeTab, setActiveTab] = useState<
    | 'control'
    | 'marcaciones'
    | 'personal'
    | 'importacion'
    | 'servicios'
    | 'ciudades'
    | 'meta'
    | 'anuncios'
    | 'actividades'
    | 'configuracion'
    | 'vistas'
    | 'comparar'
  >('control');
  const [globalTimeInput, setGlobalTimeInput] = useState<number>(10);
  const [draggedViewId, setDraggedViewId] = useState<number | null>(null);
  const [dragOverViewId, setDragOverViewId] = useState<number | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const sortedViews = [...viewsConfig].sort((a, b) => a.order - b.order);
  const activeViews = getActiveViews();
  const currentView = getCurrentView();
  const totalCycleSeconds = activeViews.reduce((acc, curr) => acc + curr.seconds, 0);

  useEffect(() => {
    let cancelled = false;
    checkAuth().finally(() => {
      if (!cancelled) setIsAuthChecked(true);
    });
    return () => {
      cancelled = true;
    };
  }, [checkAuth]);

  // Carga datos y control de la TV desde RP-TECH solo con sesión iniciada.
  useEffect(() => {
    if (!isAuthenticated) return;
    useSimonModuleStore.getState().hydrate();
    void initialize('TV-SALA-01');
    const timer = setInterval(() => void syncControl(), 2000);
    return () => clearInterval(timer);
  }, [isAuthenticated, initialize, syncControl]);

  // Set initial global time input once on mount from stored views
  useEffect(() => {
    if (viewsConfig && viewsConfig.length > 0) {
      const active = viewsConfig.filter((v) => v.active).sort((a, b) => a.order - b.order);
      const initialSec = active[0]?.seconds || viewsConfig[0]?.seconds || 10;
      setGlobalTimeInput(Math.max(3, initialSec));
    }
    // La configuración inicial se captura una sola vez; los cambios posteriores llegan por eventos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // El tema se aplica al <html> para que globals.css lo pinte en admin y en la TV.
  // El control vive en admin y se persiste en localStorage (simon-screen-theme).
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-screen-theme', theme);
    return () => {
      root.removeAttribute('data-screen-theme');
    };
  }, [theme]);

  // Prevent flash while checking localStorage session
  if (!isAuthChecked) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[var(--background)] text-slate-600">
        <div className="w-8 h-8 border-2 border-[#E6007E] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // If not authenticated, guard route and display animated login
  if (!isAuthenticated) {
    return <AdminLogin />;
  }

  const changeScreenTheme = (nextTheme: 'light' | 'dark') => {
    setTheme(nextTheme);
    setNotification(
      nextTheme === 'dark'
        ? 'Tema oscuro aplicado a la pantalla principal'
        : 'Tema claro aplicado a la pantalla principal',
    );
    setTimeout(() => setNotification(null), 3000);
  };

  const navItems: {
    id: typeof activeTab;
    label: string;
    /** Nombre que se muestra en el menú: la pantalla de la TV a la que corresponde. */
    tv: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'control',
      label: 'Control de TV',
      tv: 'Todas las vistas',
      description: 'Transmisión, orden, vistas activas y tiempos de rotación',
      icon: Tv,
    },
    {
      id: 'servicios',
      label: 'Servicios de hoy',
      tv: 'Servicios de hoy',
      description: 'Servicios de hoy y programación técnica con catálogos de RP-TECH',
      icon: ClipboardList,
    },
    {
      id: 'ciudades',
      label: 'Ciudades',
      tv: 'Ciudades',
      description: 'Catálogo de ciudades y estadísticas de servicios por ciudad y estado',
      icon: MapPin,
    },
    {
      id: 'marcaciones',
      label: 'Asistencia',
      tv: 'Asistencia',
      description: 'Carga diaria HH:MM, grilla semanal y proyección mensual en TV',
      icon: Clock,
    },
    {
      id: 'personal',
      label: 'Personal',
      tv: 'Personal',
      description: 'Directorio del equipo, códigos de huellero y pendientes por revisar',
      icon: Users,
    },
    {
      id: 'importacion',
      label: 'Huellero',
      tv: 'Huellero',
      description: 'Carga masiva de marcaciones CSV sin duplicados',
      icon: FileSpreadsheet,
    },
    {
      id: 'meta',
      label: 'Meta del mes',
      tv: 'Meta del mes',
      description: 'Metas mensuales, avance, estados, días restantes e imagen opcional',
      icon: Target,
    },
    {
      id: 'anuncios',
      label: 'Anuncio de hoy',
      tv: 'Anuncio de hoy',
      description: 'Crear, editar, ocultar o mostrar anuncios en la pantalla principal',
      icon: Megaphone,
    },
    {
      id: 'actividades',
      label: 'Actividades Internas',
      tv: 'Actividades Internas',
      description: 'Seguimiento paginado de actividades internas del equipo técnico',
      icon: ListTodo,
    },
    {
      id: 'comparar',
      label: 'Comparar pantallas',
      tv: 'Comparar pantallas',
      description: 'Compara servicios de RP-TECH contra servicios manuales (T10)',
      icon: GitCompareArrows,
    },
    {
      id: 'vistas',
      label: 'Vistas de prueba',
      tv: 'Vistas de prueba',
      description: 'Vista previa embebida de las pantallas de SIMON',
      icon: Code,
    },
    {
      id: 'configuracion',
      label: 'Configuración',
      tv: 'Configuración',
      description: 'Horarios, tolerancia, fuente de servicios, meta y pausa',
      icon: Settings,
    },
  ];

  const activeNav = navItems.find((item) => item.id === activeTab) ?? navItems[0];

  const handleSelectTab = (tab: typeof activeTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col lg:flex-row">
      {/* Floating Notification */}
      {notification && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-900 text-white shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-sm font-bold">{notification}</span>
        </div>
      )}

      {/* Mobile Top Bar */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            aria-label="Abrir menú de navegación"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#E6007E] block leading-none">
              SIMON Admin
            </span>
            <span className="text-sm font-semibold text-slate-900 truncate block">
              {activeNav.label}
            </span>
          </div>
        </div>

        <Link
          href="/pantalla/TV-SALA-01"
          target="_blank"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E6007E] hover:bg-[#C9006E] text-white font-bold text-xs shadow-sm shrink-0"
        >
          <Tv className="w-3.5 h-3.5" />
          <span>TV en vivo</span>
        </Link>
      </div>

      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-white border-r border-slate-200/80 flex flex-col transition-all duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:shrink-0 ${
          sidebarCollapsed ? 'w-56 lg:w-16' : 'w-56'
        } ${mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}
      >
        {/* Brand */}
        <div className="relative h-14 px-3 border-b border-slate-200/80 flex items-center justify-center">
          <div
            className={`flex items-center justify-center pr-6 ${sidebarCollapsed ? 'lg:hidden' : ''}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/go-service-latam.png"
              alt="GO Service LATAM"
              width={1103}
              height={285}
              className="h-auto w-32 shrink-0"
            />
          </div>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            className={`hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors ${
              sidebarCollapsed ? '' : 'absolute right-2'
            }`}
            title={sidebarCollapsed ? 'Expandir menú' : 'Contraer menú'}
            aria-label={sidebarCollapsed ? 'Expandir menú' : 'Contraer menú'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden absolute right-2 p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Cerrar menú"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Secciones de administración"
          className="flex-1 overflow-y-auto p-2 space-y-0.5"
        >
          {!sidebarCollapsed && (
            <span className="hidden lg:block px-2.5 pt-1 pb-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Secciones
            </span>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                title={`${item.tv} — ${item.label}`}
                className={`w-full flex items-center ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-0 px-2.5' : 'px-2.5'
                } gap-2.5 py-2 rounded-lg text-[13px] transition-colors text-left ${
                  isActive
                    ? 'bg-slate-900 text-white font-semibold'
                    : 'text-slate-600 font-medium hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#E6007E]' : ''}`} />
                <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>{item.tv}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer Actions */}
        <div className="p-2.5 border-t border-slate-200/80 space-y-1.5 bg-slate-50/60">
          <Link
            href="/pantalla/TV-SALA-01"
            target="_blank"
            title="Abrir TV en vivo"
            className={`w-full flex items-center justify-center gap-2 ${
              sidebarCollapsed ? 'lg:px-0 px-3' : 'px-3'
            } py-2 rounded-lg bg-[#E6007E] hover:bg-[#C9006E] text-white font-semibold text-xs transition-all active:scale-95`}
          >
            <Tv className="w-3.5 h-3.5 shrink-0" />
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Abrir TV en vivo</span>
          </Link>

          <button
            type="button"
            onClick={() => changeScreenTheme(theme === 'dark' ? 'light' : 'dark')}
            className={`w-full flex items-center justify-center gap-2 ${
              sidebarCollapsed ? 'lg:px-0 px-3' : 'px-3'
            } py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-medium text-xs transition-all active:scale-95`}
            title={
              theme === 'dark'
                ? 'Cambiar la pantalla principal a tema claro'
                : 'Cambiar la pantalla principal a tema oscuro'
            }
            aria-pressed={theme === 'dark'}
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            )}
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>
              {theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
            </span>
          </button>

          <div
            className={`pt-2 border-t border-slate-200/80 flex items-center ${
              sidebarCollapsed ? 'lg:justify-center justify-between' : 'justify-between'
            } gap-2`}
          >
            {user && (
              <div
                className={`min-w-0 flex items-center gap-2 text-[11px] ${
                  sidebarCollapsed ? 'lg:hidden' : ''
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                <div className="min-w-0">
                  <span className="text-slate-700 font-semibold block truncate">{user.email}</span>
                  <span className="text-slate-400 capitalize block leading-tight text-[10px]">
                    {user.role}
                  </span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => logout()}
              className="p-1.5 rounded-lg border border-red-200/80 bg-red-50/50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer shrink-0"
              title="Cerrar sesión de administrador"
              aria-label="Cerrar sesión"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 px-4 py-4 md:px-6 md:py-5">
        <div className="max-w-7xl mx-auto space-y-4">
          <SimonSyncBanner />
          {/* Tab Content: Control de Pantalla */}
          {activeTab === 'control' && (
            <div className="space-y-4">
              {/* 1. Estado de Transmisión en todo el ancho (sin borde) */}
              <div className="py-1 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-2">
                    <Tv className="w-3.5 h-3.5 text-[#E6007E]" />
                    <span>Estado de Transmisión</span>
                    <span className="text-slate-300">·</span>
                    <span className="font-mono text-slate-700 normal-case">TV-SALA-01</span>
                  </h2>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-0 lg:divide-x divide-slate-200/80">
                  <div className="lg:pr-5 flex items-center gap-3 min-w-0">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-[#E6007E]">
                      <Tv className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <span className="text-[11px] text-slate-400 uppercase font-medium block">
                        Vista actual
                      </span>
                      <p className="text-base sm:text-lg font-semibold text-slate-900 leading-tight truncate">
                        {currentView?.title || 'Rotando'}
                      </p>
                      <span className="text-xs text-slate-500 font-mono">
                        Diapositiva {currentSlide} de {totalSlides}
                      </span>
                    </div>
                  </div>

                  <div className="lg:px-5 flex items-center gap-3 min-w-0">
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 ${
                        isPaused ? 'text-amber-500' : 'text-emerald-600'
                      }`}
                    >
                      {isPaused ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </span>
                    <div className="min-w-0">
                      <span className="text-[11px] text-slate-400 uppercase font-medium block">
                        Modo
                      </span>
                      <p
                        className={`text-base sm:text-lg font-semibold leading-tight ${
                          isPaused ? 'text-amber-600' : 'text-emerald-600'
                        }`}
                      >
                        {isPaused ? 'Pausado' : 'Reproduciendo'}
                      </p>
                      <span className="text-xs text-slate-500 block">
                        {activeViews.length} vistas activas
                      </span>
                    </div>
                  </div>

                  <div className="lg:px-5 flex items-center gap-3 min-w-0">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-slate-600">
                      <Clock className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <span className="text-[11px] text-slate-400 uppercase font-medium block">
                        Tiempo por vista
                      </span>
                      <p className="text-base sm:text-lg font-semibold font-mono text-slate-900 leading-tight">
                        {currentView?.seconds || secondsPerSlide} seg
                      </p>
                      <span className="text-xs text-slate-500 font-mono">
                        Ciclo total {totalCycleSeconds}s
                      </span>
                    </div>
                  </div>

                  <div className="lg:pl-5 flex items-center gap-3 min-w-0">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200/80 text-slate-600">
                      <RotateCcw className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <span className="text-[11px] text-slate-400 uppercase font-medium block">
                        Auto-reanudación
                      </span>
                      <p className="text-base sm:text-lg font-semibold font-mono text-slate-900 leading-tight">
                        10 min
                      </p>
                      <span className="text-xs text-slate-500 block">Tras pausa manual</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2 columnas equilibradas (5 / 7): Controles | Secuencia de vistas */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Columna Izquierda (5): Control Remoto + Música + Tema */}
                <div className="lg:col-span-5 flex flex-col gap-4">
                  {/* 2. Comandos de Control Remoto */}
                  <div className="glass-panel neumorph-shadow rounded-xl p-5 border border-slate-200 space-y-4">
                    <h2 className="text-base font-semibold text-slate-900">
                      Comandos de Control Remoto
                    </h2>

                    <div className="flex items-center justify-center gap-4 py-1">
                      <button
                        type="button"
                        onClick={prevSlide}
                        className="p-3.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all active:scale-95"
                        title="Anterior"
                        aria-label="Anterior"
                      >
                        <ChevronLeft className="w-6 h-6" />
                      </button>

                      <button
                        type="button"
                        onClick={togglePause}
                        className={`p-5 rounded-full text-white shadow-sm transition-all active:scale-95 ${
                          isPaused
                            ? 'bg-emerald-600 hover:bg-emerald-700'
                            : 'bg-[#E6007E] hover:bg-[#C9006E]'
                        }`}
                        title={isPaused ? 'Reanudar' : 'Pausar'}
                        aria-label={isPaused ? 'Reanudar' : 'Pausar'}
                      >
                        {isPaused ? (
                          <Play className="w-7 h-7 fill-current" />
                        ) : (
                          <Pause className="w-7 h-7 fill-current" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={nextSlide}
                        className="p-3.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all active:scale-95"
                        title="Siguiente"
                        aria-label="Siguiente"
                      >
                        <ChevronRight className="w-6 h-6" />
                      </button>
                    </div>

                    <div>
                      <span className="text-[11px] text-slate-500 uppercase font-medium block mb-2">
                        Saltar directamente a diapositiva activa:
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {activeViews.map((v, idx) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => goToSlide(idx + 1)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs transition-all text-left flex items-center justify-between ${
                              currentView?.id === v.id
                                ? 'bg-[#E6007E] text-white font-semibold'
                                : 'bg-slate-100 text-slate-600 font-medium hover:bg-slate-200 hover:text-slate-900'
                            }`}
                          >
                            <span className="truncate">
                              {idx + 1}.{' '}
                              {{
                                servicios: 'Servicios',
                                proximos_servicios: 'Próximos serv.',
                                puntualidad: 'Punt. hoy',
                                puntualidad_semana: 'Punt. semana',
                                puntualidad_mes: 'Punt. mes',
                                puntualidad_equipos: 'Comp. equipos',
                                ranking: 'Ranking',
                                meta: 'Meta',
                                anuncio: 'Anuncio',
                                actividades: 'Actividades',
                              }[v.tipo] ?? v.title}
                            </span>
                            {currentView?.id === v.id && (
                              <ArrowRight className="w-3.5 h-3.5 shrink-0 ml-1" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 3. Música de fondo */}
                  <MusicControl />

                  {/* 4. Tema de la TV */}
                  <div className="glass-panel neumorph-shadow rounded-xl p-4 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                        <Palette className="w-4 h-4 text-[#E6007E]" />
                        <span>Tema de la TV</span>
                      </h2>
                      <span className="text-[11px] font-medium text-slate-500">
                        {theme === 'dark' ? 'Oscuro' : 'Claro'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => changeScreenTheme('light')}
                        aria-pressed={theme === 'light'}
                        className={`flex items-center justify-center gap-2 rounded-lg border py-2 px-2.5 text-xs font-medium transition-all ${
                          theme === 'light'
                            ? 'border-[#E6007E] bg-[#E6007E]/5 text-slate-900'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <Sun className="w-3.5 h-3.5 text-amber-500" />
                        <span>Claro</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => changeScreenTheme('dark')}
                        aria-pressed={theme === 'dark'}
                        className={`flex items-center justify-center gap-2 rounded-lg border py-2 px-2.5 text-xs font-medium transition-all ${
                          theme === 'dark'
                            ? 'border-[#E6007E] bg-[#E6007E]/5 text-slate-900'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <Moon className="w-3.5 h-3.5 text-indigo-500" />
                        <span>Oscuro</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Columna Derecha (7): Secuencia de vistas */}
                <div className="lg:col-span-7 flex">
                  <div className="glass-panel neumorph-shadow rounded-xl p-4 sm:p-5 border border-slate-200 space-y-3.5 w-full flex flex-col">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div>
                        <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                          <SlidersHorizontal className="w-4 h-4 text-[#E6007E]" />
                          <span>Secuencia de vistas</span>
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Arrastrá o usá las flechas para ordenar; activá u ocultá vistas de la
                          rotación.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          resetToDefaultViews();
                          setGlobalTimeInput(10);
                          setNotification(
                            'Valores restaurados al estado inicial por defecto (Default)',
                          );
                          setTimeout(() => setNotification(null), 3500);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs border border-slate-200 transition-all active:scale-95"
                        title="Restablecer el orden y tiempos iniciales por defecto"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-[#E6007E]" />
                        <span>Restablecer</span>
                      </button>
                    </div>

                    {/* Duración por vista integrada */}
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#E6007E]/[0.04] border border-[#E6007E]/25">
                      <div className="flex items-center gap-3">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#E6007E]/10 text-[#E6007E]">
                          <Clock className="w-4 h-4" />
                        </span>
                        <div>
                          <span className="text-sm font-semibold text-slate-900 block leading-tight">
                            Duración por vista
                          </span>
                          <span className="text-xs text-slate-500">
                            Ciclo total:{' '}
                            <span className="font-mono text-slate-700">{totalCycleSeconds}s</span> (
                            {(totalCycleSeconds / 60).toFixed(1)} min · {activeViews.length}{' '}
                            activas)
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={3}
                          max={300}
                          aria-label="Duración por vista en segundos"
                          value={globalTimeInput === 0 ? '' : globalTimeInput}
                          onChange={(e) => {
                            const raw = e.target.value;
                            if (raw === '') {
                              setGlobalTimeInput(0);
                            } else {
                              const val = parseInt(raw, 10);
                              setGlobalTimeInput(isNaN(val) ? 3 : val);
                            }
                          }}
                          onBlur={() => {
                            if (!globalTimeInput || globalTimeInput < 3) {
                              setGlobalTimeInput(3);
                            }
                          }}
                          className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-center font-mono text-slate-900"
                        />
                        <span className="text-xs text-slate-500">seg</span>
                        <button
                          type="button"
                          onClick={() => {
                            const finalSecs = Math.max(3, globalTimeInput || 3);
                            setGlobalTimeInput(finalSecs);
                            setGlobalSeconds(finalSecs);
                            setNotification(
                              `Se actualizaron todas las vistas a ${finalSecs} segundos`,
                            );
                            setTimeout(() => setNotification(null), 3500);
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-white font-semibold text-xs transition-all active:scale-95"
                        >
                          Aplicar
                        </button>
                      </div>
                    </div>

                    {/* Lista compacta drag & drop */}
                    <div className="space-y-2 flex-1">
                      {sortedViews.map((view, index) => {
                        const isFirst = index === 0;
                        const isLast = index === sortedViews.length - 1;
                        const isActiveNow = currentView?.id === view.id;
                        const isBeingDragged = draggedViewId === view.id;
                        const isDropTarget = dragOverViewId === view.id;

                        return (
                          <div
                            key={view.id}
                            draggable={true}
                            onDragStart={(e) => {
                              setDraggedViewId(view.id);
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', String(view.id));
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.dataTransfer.dropEffect = 'move';
                              if (dragOverViewId !== view.id) {
                                setDragOverViewId(view.id);
                              }
                            }}
                            onDragLeave={() => {
                              if (dragOverViewId === view.id) {
                                setDragOverViewId(null);
                              }
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              if (draggedViewId !== null && draggedViewId !== view.id) {
                                reorderViews(draggedViewId, view.id);
                                setNotification(`Secuencia actualizada: ${view.title}`);
                                setTimeout(() => setNotification(null), 2500);
                              }
                              setDraggedViewId(null);
                              setDragOverViewId(null);
                            }}
                            onDragEnd={() => {
                              setDraggedViewId(null);
                              setDragOverViewId(null);
                            }}
                            className={`px-3 py-2.5 rounded-lg border transition-all flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing select-none ${
                              isBeingDragged
                                ? 'opacity-40 border-dashed border-[#E6007E] bg-[#E6007E]/10'
                                : isDropTarget
                                  ? 'border-2 border-[#E6007E] bg-[#E6007E]/10'
                                  : view.active
                                    ? isActiveNow
                                      ? 'bg-[#E6007E]/5 border-[#E6007E]/40'
                                      : 'bg-white border-slate-200 hover:border-slate-300'
                                    : 'bg-slate-50 border-dashed border-slate-300 opacity-60'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <GripVertical className="w-4 h-4 text-slate-400 shrink-0" />

                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={isFirst}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveViewOrder(view.id, 'up');
                                  }}
                                  className={`p-1 rounded hover:bg-slate-100 ${
                                    isFirst ? 'opacity-20 cursor-not-allowed' : 'text-slate-600'
                                  }`}
                                  title="Subir"
                                  aria-label={`Subir ${view.title}`}
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={isLast}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveViewOrder(view.id, 'down');
                                  }}
                                  className={`p-1 rounded hover:bg-slate-100 ${
                                    isLast ? 'opacity-20 cursor-not-allowed' : 'text-slate-600'
                                  }`}
                                  title="Bajar"
                                  aria-label={`Bajar ${view.title}`}
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                              </div>

                              <span className="font-mono font-medium text-xs w-6 text-center text-slate-400 shrink-0">
                                #{view.order}
                              </span>

                              <span className="font-medium text-sm text-slate-800 truncate">
                                {view.title}
                              </span>

                              {isActiveNow && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-[#E6007E]/10 text-[#E6007E] shrink-0">
                                  En TV
                                </span>
                              )}
                            </div>

                            <div
                              className="flex items-center gap-1.5 shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => toggleViewActive(view.id)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                                  view.active
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-slate-100 text-slate-500 border border-slate-200'
                                }`}
                                title={
                                  view.active ? 'Ocultar de la rotación' : 'Activar en la rotación'
                                }
                              >
                                {view.active ? (
                                  <Eye className="w-3.5 h-3.5" />
                                ) : (
                                  <EyeOff className="w-3.5 h-3.5" />
                                )}
                                <span className="hidden sm:inline">
                                  {view.active ? 'Activa' : 'Oculta'}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => goToViewId(view.id)}
                                className="p-1.5 rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                                title="Mostrar esta vista ahora en la TV"
                                aria-label={`Mostrar ${view.title}`}
                              >
                                <ArrowRight className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Sprint 2 Admin Forms */}
          {activeTab === 'marcaciones' && (
            <MarcacionesAdminForm
              onNotify={(message) => {
                setNotification(message);
                setTimeout(() => setNotification(null), 3000);
              }}
            />
          )}

          {activeTab === 'personal' && (
            <PersonalAdminForm
              onNotify={(message) => {
                setNotification(message);
                setTimeout(() => setNotification(null), 3000);
              }}
            />
          )}

          {activeTab === 'importacion' && (
            <ImportacionHuelleroForm
              onNotify={(message) => {
                setNotification(message);
                setTimeout(() => setNotification(null), 3500);
              }}
            />
          )}

          {activeTab === 'servicios' && (
            <ServicesEditor
              onNotify={(message) => {
                setNotification(message);
                setTimeout(() => setNotification(null), 3000);
              }}
            />
          )}

          {activeTab === 'ciudades' && (
            <CiudadesAdminPanel
              onNotify={(message) => {
                setNotification(message);
                setTimeout(() => setNotification(null), 3000);
              }}
            />
          )}

          {activeTab === 'meta' && (
            <GoalEditor
              onNotify={(message) => {
                setNotification(message);
                setTimeout(() => setNotification(null), 3000);
              }}
            />
          )}

          {activeTab === 'anuncios' && (
            <AnnouncementsEditor
              onNotify={(message) => {
                setNotification(message);
                setTimeout(() => setNotification(null), 3000);
              }}
            />
          )}

          {activeTab === 'actividades' && (
            <ActivitiesEditor
              onNotify={(message) => {
                setNotification(message);
                setTimeout(() => setNotification(null), 3000);
              }}
            />
          )}

          {activeTab === 'comparar' && <CompararPantallasPanel />}

          {activeTab === 'vistas' && <VistasPruebaPanel />}

          {activeTab === 'configuracion' && (
            <ConfiguracionAdminForm
              onNotify={(message) => {
                setNotification(message);
                setTimeout(() => setNotification(null), 3000);
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}
