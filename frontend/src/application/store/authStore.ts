import { create } from 'zustand';
import { getSupabase, isSupabaseConfigured } from '../../infrastructure/supabase/client';

interface User {
  id?: string;
  email: string;
  name: string;
  role: 'coordinacion' | 'gerencia' | 'admin' | 'pantalla';
}

interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, pass: string) => Promise<boolean>;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

function mapSupabaseUser(supaUser: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}): User {
  const email = supaUser.email ?? '';
  const metaName =
    typeof supaUser.user_metadata?.nombre_completo === 'string'
      ? supaUser.user_metadata.nombre_completo
      : typeof supaUser.user_metadata?.name === 'string'
        ? supaUser.user_metadata.name
        : email.split('@')[0] || 'Usuario';
  const rawRole = String(supaUser.user_metadata?.role ?? 'coordinacion').toLowerCase();
  const role: User['role'] =
    rawRole === 'gerencia' || rawRole === 'gerente'
      ? 'gerencia'
      : rawRole === 'admin' || rawRole === 'superadmin'
        ? 'admin'
        : rawRole === 'pantalla'
          ? 'pantalla'
          : 'coordinacion';

  return {
    id: supaUser.id,
    email,
    name: metaName,
    role,
  };
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  user: null,
  isLoading: false,
  error: null,

  checkAuth: async () => {
    if (typeof window === 'undefined') return;

    if (isSupabaseConfigured) {
      try {
        const { data } = await getSupabase().auth.getSession();
        const supaUser = data.session?.user;
        if (supaUser) {
          set({ isAuthenticated: true, user: mapSupabaseUser(supaUser), error: null });
        } else {
          set({ isAuthenticated: false, user: null });
        }
      } catch {
        set({ isAuthenticated: false, user: null });
      }
      return;
    }

    const stored = localStorage.getItem('simon-auth-session');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        set({ isAuthenticated: true, user: parsed });
      } catch {
        localStorage.removeItem('simon-auth-session');
      }
    }
  },

  login: async (email: string, pass: string) => {
    set({ isLoading: true, error: null });

    if (!email || !pass) {
      set({ isLoading: false, error: 'Por favor completá todos los campos' });
      return false;
    }

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await getSupabase().auth.signInWithPassword({
          email: email.trim(),
          password: pass,
        });
        if (error || !data.user) {
          set({
            isLoading: false,
            error: error?.message || 'Credenciales inválidas en RP-TECH',
          });
          return false;
        }
        set({
          isAuthenticated: true,
          user: mapSupabaseUser(data.user),
          isLoading: false,
          error: null,
        });
        return true;
      } catch (err) {
        set({
          isLoading: false,
          error: err instanceof Error ? err.message : 'No se pudo iniciar sesión en RP-TECH',
        });
        return false;
      }
    }

    // Respaldo local únicamente cuando no hay variables de Supabase configuradas
    if (pass.length < 4) {
      set({ isLoading: false, error: 'La contraseña debe tener al menos 4 caracteres' });
      return false;
    }

    const mockUser: User = {
      email,
      name: email.split('@')[0] || 'Coordinador',
      role: 'coordinacion',
    };

    if (typeof window !== 'undefined') {
      localStorage.setItem('simon-auth-session', JSON.stringify(mockUser));
    }

    set({ isAuthenticated: true, user: mockUser, isLoading: false, error: null });
    return true;
  },

  logout: () => {
    if (isSupabaseConfigured) {
      void getSupabase().auth.signOut();
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('simon-auth-session');
    }
    set({ isAuthenticated: false, user: null, error: null });
  },
}));
