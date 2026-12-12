'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  CalendarCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Monitor,
  Send,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { useAuthStore } from '../../../application/store/authStore';

interface ScreenLoginProps {
  screenCode?: string;
}

export const ScreenLogin: React.FC<ScreenLoginProps> = () => {
  const { login, isLoading, error } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await login(email.trim(), password);
  };

  return (
    <div className="min-h-dvh w-full relative overflow-hidden bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-8 dot-grid-pattern selection:bg-[#E6007E] selection:text-white">
      {/* Floating Animated Bokeh Orbs (GO Service LATAM Brand Colors on Dark) */}
      <div className="absolute top-1/4 left-1/6 w-80 h-80 rounded-full bg-gradient-to-tr from-[#E6007E]/25 to-amber-500/15 blur-3xl pointer-events-none animate-float-slow" />
      <div className="absolute bottom-1/4 right-1/6 w-96 h-96 rounded-full bg-gradient-to-br from-blue-600/20 to-[#E6007E]/20 blur-3xl pointer-events-none animate-float-reverse" />
      <div className="absolute top-2/3 left-1/3 w-56 h-56 rounded-full bg-amber-400/10 blur-2xl pointer-events-none animate-float-slow" />

      {/* Top Bar with Admin Link */}
      <div className="absolute top-4 sm:top-6 right-4 sm:right-8 z-30 flex items-center gap-3">
        <Link
          href="/admin"
          className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-xs sm:text-sm font-bold text-slate-200 hover:text-white border border-slate-700/80 backdrop-blur-md transition-all shadow-lg"
        >
          <Settings className="w-4 h-4 text-[#FF2D95]" />
          <span>Ir a Admin</span>
        </Link>
      </div>

      {/* Main 2-Column Responsive Card Container */}
      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center my-auto">
        {/* Left Column: Brand & Screen Features */}
        <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left space-y-6">
          <div className="flex flex-col items-center lg:items-start space-y-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/go-service-latam.png"
              alt="GO Service LATAM"
              width={1103}
              height={285}
              className="h-auto w-48 sm:w-56 !bg-transparent !p-0 invert hue-rotate-180"
            />

            <div className="space-y-1">
              <div className="flex items-center justify-center lg:justify-start gap-3">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-wider text-white">
                  SIMON
                </h1>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6007E]/15 border border-[#E6007E]/40 text-xs font-extrabold tracking-wider text-[#FF2D95] uppercase">
                  <Monitor className="w-3.5 h-3.5" />
                  TV
                </span>
              </div>
              <p className="text-xs sm:text-sm font-bold tracking-[0.25em] text-[#FF2D95] uppercase">
                Pantalla de Monitoreo en Vivo
              </p>
            </div>
          </div>

          <div className="w-24 h-0.5 bg-gradient-to-r from-[#E6007E] to-transparent hidden lg:block" />

          <div className="space-y-3 max-w-md text-left w-full">
            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-amber-500/40 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-100">Servicios y puntualidad en vivo</p>
                <p className="text-xs text-slate-400">
                  Datos directos desde RP-TECH sin recargas manuales
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-[#E6007E]/40 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-[#E6007E]/15 border border-[#E6007E]/30 flex items-center justify-center text-[#FF2D95] shrink-0">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-100">
                  Control remoto en tiempo real
                </p>
                <p className="text-xs text-slate-400">
                  Rotación, pausas, anuncios, tema y música sincronizados
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-blue-500/40 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-100">Sesión persistente de pantalla</p>
                <p className="text-xs text-slate-400">
                  Se inicia una sola vez y queda activa al reiniciar la TV
                </p>
              </div>
            </div>
          </div>

          <div className="text-xs font-mono tracking-widest text-slate-500 pt-1">
            VERSIÓN 1.2 · GO SERVICE LATAM 2026
          </div>
        </div>

        {/* Right Column: High-Contrast Dark Card */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto">
          <div className="rounded-3xl p-6 sm:p-9 bg-slate-900/95 border border-slate-800 shadow-2xl shadow-black/60 backdrop-blur-2xl space-y-6 relative overflow-hidden">
            {/* Top Accent Gradient Bar */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#E6007E] via-pink-500 to-amber-500" />

            {/* Card Header */}
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Conectar pantalla TV
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Ingresa las credenciales de la cuenta con rol{' '}
                <span className="font-mono text-slate-200">pantalla</span> vinculada a la{' '}
                <span className="font-semibold text-white">TV</span>.
              </p>
            </div>

            {/* Error banner if any */}
            {error && (
              <div className="p-3 rounded-xl bg-red-950/70 border border-red-800/80 text-red-200 text-xs font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-400 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Correo de pantalla
                </label>
                <div className="relative">
                  <Mail className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="pantalla1@rptech.com"
                    autoComplete="username"
                    required
                    className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-950/90 border border-slate-700 focus:border-[#E6007E] focus:ring-2 focus:ring-[#E6007E]/30 text-white placeholder-slate-500 text-sm font-medium transition-all outline-none"
                  />
                </div>
              </div>

              {/* Password Input with Interactive Toggle */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                    className="w-full pl-11 pr-12 py-3 rounded-xl bg-slate-950/90 border border-slate-700 focus:border-[#E6007E] focus:ring-2 focus:ring-[#E6007E]/30 text-white placeholder-slate-500 text-sm font-medium transition-all outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 z-20 cursor-pointer transition-colors"
                    title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5 text-amber-400" />
                    ) : (
                      <Eye className="w-5 h-5 text-slate-400" />
                    )}
                  </button>
                </div>
              </div>

              {/* Info notice */}
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start gap-2.5 text-xs text-slate-300">
                <Monitor className="w-4 h-4 text-[#FF2D95] shrink-0 mt-0.5" />
                <span>
                  Esta sesión queda guardada automáticamente en el navegador de la TV para que no
                  sea necesario volver a escribirla.
                </span>
              </div>

              {/* Submit CTA Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#E6007E] to-[#C9006E] hover:from-[#FF2D95] hover:to-[#E6007E] text-white font-black text-sm tracking-wide shadow-lg shadow-[#E6007E]/30 hover:shadow-[#E6007E]/50 active:scale-[0.98] transition-all flex items-center justify-center gap-2 group disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Send className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    <span>Activar Pantalla TV</span>
                  </>
                )}
              </button>
            </form>

            {/* Support footer */}
            <div className="text-center pt-2 text-xs text-slate-400">
              ¿Sin acceso? Verifica la vinculación de la pantalla en{' '}
              <Link href="/admin" className="text-[#FF2D95] hover:underline font-bold">
                SIMON-ADMIN
              </Link>
              .
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
