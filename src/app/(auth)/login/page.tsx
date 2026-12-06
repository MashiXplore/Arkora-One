// src/app/(auth)/login/page.tsx
// Página de inicio de sesión de Arkora en 2 columnas sin scroll:
// - Izquierda: Asistente estilo Tux en líneas blancas caminando, alzando herramienta, tapándose los ojos y con mensajes de recepcionista.
// - Derecha: Formulario esencial y limpio sin texto de relleno (solo Arkora, email, contraseña y botón).
// - Fondo: Lluvia de meteoros de hardware con estelas neón.
// Skills: react-modernization, security-auditor, modern-web-guidance

'use client';

import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { loginSchema, type LoginInput } from '@/backend/validators/user.validator';
import { authService } from '@/frontend/services/auth.service';
import { Mail, Lock, Eye, EyeOff, Loader2, ArrowRight } from 'lucide-react';
import { HardwareMeteorBackground } from '@/frontend/components/modules/auth/HardwareMeteorBackground';
import { CuteComputerMascot } from '@/frontend/components/modules/auth/CuteComputerMascot';

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isEmailFocused, setIsEmailFocused] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [hasError, setHasError] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const watchedPassword = useWatch({ control, name: 'password' }) || '';

  const onSubmit = async (data: LoginInput) => {
    setHasError(false);
    try {
      const result = await authService.login(data);
      if (result.success) {
        setIsSuccess(true);
        toast.success(`¡Bienvenido, ${result.data.name}!`);
        setTimeout(() => {
          router.push('/dashboard');
        }, 500);
      } else {
        setHasError(true);
        toast.error(result.error?.message ?? 'Credenciales incorrectas');
        setTimeout(() => setHasError(false), 2000);
      }
    } catch {
      setHasError(true);
      toast.error('Error de conexión al servidor');
      setTimeout(() => setHasError(false), 2000);
    }
  };

  return (
    <div className="relative h-screen max-h-screen w-screen overflow-hidden bg-[#050811] flex items-center justify-center p-3 sm:p-5 select-none">
      {/* 1. Fondo animado de Meteoros de Hardware */}
      <HardwareMeteorBackground />

      {/* Resplandores ambientales de fondo */}
      <div className="absolute top-1/3 left-1/4 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/3 right-1/4 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* 2. Tarjeta Maestra en 2 Columnas (Sólida, sin traspaso de partículas y ajustada a 100vh sin scroll) */}
      <div
        id="login-card"
        className="relative z-10 w-full max-w-3xl bg-[#090d16] border border-white/20 rounded-3xl shadow-[0_25px_60px_rgba(0,0,0,0.85),0_0_35px_rgba(37,99,235,0.18)] overflow-hidden grid grid-cols-1 md:grid-cols-2"
      >
        
        {/* ─────────────────────────────────────────────────────────────
            COLUMNA IZQUIERDA: ASISTENTE TI TUX EN LÍNEAS BLANCAS + ARKORA
           ───────────────────────────────────────────────────────────── */}
        <div className="bg-gradient-to-br from-slate-950/90 via-blue-950/40 to-slate-900/90 p-5 sm:p-7 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-white/10 text-center">
          {/* Título limpio sin relleno */}
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-1">
            Arkora
          </h1>

          {/* Asistente Tux en líneas blancas con caminar, alzar herramienta, taparse los ojos y recepcionista */}
          <CuteComputerMascot
            isEmailFocused={isEmailFocused}
            isPasswordFocused={isPasswordFocused}
            passwordLength={watchedPassword.length}
            showPassword={showPassword}
            isSubmitting={isSubmitting}
            isSuccess={isSuccess}
            hasError={hasError}
          />
        </div>

        {/* ─────────────────────────────────────────────────────────────
            COLUMNA DERECHA: FORMULARIO BÁSICO Y LIMPIO SIN RELLENO
           ───────────────────────────────────────────────────────────── */}
        <div className="p-6 sm:p-8 flex flex-col justify-center bg-slate-900/40">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {/* Campo: Correo Electrónico */}
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
              >
                Correo Electrónico
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="admin@diaconia.com"
                  {...register('email')}
                  onFocus={() => setIsEmailFocused(true)}
                  onBlur={() => setIsEmailFocused(false)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/15 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-200"
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-xs text-red-400">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Campo: Contraseña */}
            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
              >
                Contraseña
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  {...register('password')}
                  onFocus={() => setIsPasswordFocused(true)}
                  onBlur={() => setIsPasswordFocused(false)}
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-white/5 border border-white/15 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 rounded-md transition-colors"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4 text-blue-400" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-red-400">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Botón de Ingreso */}
            <div className="pt-2">
              <button
                id="btn-login"
                type="submit"
                disabled={isSubmitting || isSuccess}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium py-2.5 px-4 rounded-xl transition-all duration-200 shadow-lg shadow-blue-600/30 hover:shadow-blue-600/50 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 focus:ring-offset-slate-900 active:scale-[0.98]"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowRight className="w-4 h-4" />
                )}
                <span>
                  {isSuccess
                    ? 'Ingresando...'
                    : isSubmitting
                    ? 'Verificando...'
                    : 'Ingresar al Sistema'}
                </span>
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
}
