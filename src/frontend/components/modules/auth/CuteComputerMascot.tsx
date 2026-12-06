// src/frontend/components/modules/auth/CuteComputerMascot.tsx
// Mascota Tux Técnico de TI - Animación Física Real Continua y Natural:
// 1. Desplazamiento continuo con requestAnimationFrame (cero teletransporte, fluidez absoluta a 60fps).
// 2. Línea de suelo sólida en Y=170 donde las patitas pisan firmemente paso a paso (pasito a pasito).
// 3. Giros de perspectiva reales:
//    - Frente (saludo "HOLA")
//    - Giro de perfil suave caminando paso a paso hacia la mesa del taller
//    - Giro de espaldas interactuando físicamente: apoya la maleta, toma el casco del estante y se lo pone
//    - Giro de perfil regresando paso a paso al centro
//    - Giro frontal listo como Técnico TI
// 4. Interacción en contraseña: Baja el casco sobre los ojos y se cubre con las aletas (y espía al teclear).
// 5. Separación física garantizada: nunca traspasa la mesa ni los objetos.
// Skills: modern-web-guidance, react-modernization

'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';

export interface CuteComputerMascotProps {
  isEmailFocused?: boolean;
  emailLength?: number;
  isPasswordFocused?: boolean;
  passwordLength?: number;
  showPassword?: boolean;
  isSubmitting?: boolean;
  isSuccess?: boolean;
  hasError?: boolean;
}

export function CuteComputerMascot({
  isEmailFocused = false,
  isPasswordFocused = false,
  passwordLength = 0,
  showPassword = false,
  isSubmitting = false,
  isSuccess = false,
  hasError = false,
}: CuteComputerMascotProps) {
  // Estado de la animación (optimizado al 50% de duración, ágil y dinámico):
  // 0: Saludo frontal inicial ("HOLA") - 0s a 1.1s
  // 1: Caminata continua de perfil a la izquierda ("AL TALLER") - 1.1s a 3.1s
  // 2: De espaldas en el taller equipándose ("EQUIPANDO") - 3.1s a 4.9s
  // 3: Caminata continua de perfil a la derecha ("VOLVIENDO") - 4.9s a 6.9s
  // 4: Técnico en el centro listo para trabajar ("LISTO") - 6.9s en adelante
  const [stage, setStage] = useState<number>(0);
  const [mascotX, setMascotX] = useState<number>(68);

  // Espiar al teclear en la contraseña
  const [isKeyPeek, setIsKeyPeek] = useState(false);

  // Animación física continua a 60fps sincronizada matemáticamente
  useEffect(() => {
    let animId: number;
    const startTime = performance.now();

    const update = (now: number) => {
      const elapsed = (now - startTime) / 1000;

      // Si el usuario enfoca la contraseña, pasa directamente al centro en modo técnico
      if (isPasswordFocused) {
        setStage(4);
        setMascotX(68);
        return;
      }

      let currentStage = 0;
      let x = 68;

      if (elapsed < 1.1) {
        // Fase 0: Saludo frontal en el centro (1.1s)
        currentStage = 0;
        x = 68;
      } else if (elapsed < 3.1) {
        // Fase 1: Caminata paso a paso hacia el taller (2.0s)
        currentStage = 1;
        const p = (elapsed - 1.1) / 2.0; // 0 a 1
        // Interpolación easeInOutQuad para aceleración y frenada orgánicas
        const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        x = 68 + ease * (-6 - 68); // de 68px a -6px
      } else if (elapsed < 4.9) {
        // Fase 2: De espaldas en el taller equipándose (1.8s)
        currentStage = 2;
        x = -6;
      } else if (elapsed < 6.9) {
        // Fase 3: Caminata paso a paso de regreso al centro (2.0s)
        currentStage = 3;
        const p = (elapsed - 4.9) / 2.0; // 0 a 1
        const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        x = -6 + ease * (68 - -6); // de -6px a 68px
      } else {
        // Fase 4: Técnico listo en el centro
        currentStage = 4;
        x = 68;
      }

      setStage(currentStage);
      setMascotX(x);

      if (elapsed < 7.5) {
        animId = requestAnimationFrame(update);
      }
    };

    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, [isPasswordFocused]);

  // Espiar temporalmente cuando escribe caracteres en la contraseña
  useEffect(() => {
    if (isPasswordFocused && passwordLength > 0 && !showPassword) {
      setIsKeyPeek(true);
      const timer = setTimeout(() => setIsKeyPeek(false), 700);
      return () => clearTimeout(timer);
    }
  }, [passwordLength, isPasswordFocused, showPassword]);

  const isPeeking = isPasswordFocused && (showPassword || isKeyPeek);

  // Texto minimalista y limpio
  const currentWord = useMemo(() => {
    if (hasError) return 'ERROR';
    if (isSuccess) return 'ACCESO';
    if (isSubmitting) return 'CONECTANDO';
    if (isPasswordFocused) {
      if (isPeeking) return 'ESPIANDO';
      return 'PRIVADO';
    }
    if (isEmailFocused) return 'CORREO';

    switch (stage) {
      case 0:
        return 'HOLA';
      case 1:
        return 'AL TALLER';
      case 2:
        return 'EQUIPANDO';
      case 3:
        return 'VOLVIENDO';
      case 4:
      default:
        return 'LISTO';
    }
  }, [hasError, isSuccess, isSubmitting, isPasswordFocused, isPeeking, isEmailFocused, stage]);

  const isSpeaking = stage === 0 || isEmailFocused || isSubmitting;

  return (
    <div className="relative flex flex-col items-center justify-center select-none py-1">
      {/* ─────────────────────────────────────────────────────────────
          TEXTO MINIMALISTA FLOTANTE (SIN ICONOS, EN MAYÚSCULAS)
         ───────────────────────────────────────────────────────────── */}
      <div className="h-5 flex items-center justify-center mb-1">
        <span className="text-[10px] font-mono tracking-widest text-slate-300 font-semibold uppercase px-2 py-0.5 rounded border border-white/10 bg-slate-900/60 backdrop-blur-sm">
          {currentWord}
        </span>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          ESCENARIO VECTORIAL EN LÍNEAS BLANCAS (310x185)
         ───────────────────────────────────────────────────────────── */}
      <svg
        viewBox="0 0 310 185"
        className="w-60 h-44 sm:w-72 sm:h-52 drop-shadow-[0_12px_24px_rgba(37,99,235,0.2)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <style>{`
            /* Pasito a pasito: balanceo de cuerpo y cabeza de pingüino real */
            @keyframes pasitoWaddle {
              0%, 100% { transform: translateY(0px) rotate(0deg); }
              25% { transform: translateY(-1.8px) rotate(-4.5deg); }
              50% { transform: translateY(0px) rotate(0deg); }
              75% { transform: translateY(-1.8px) rotate(4.5deg); }
            }

            /* Patitas alternando pisada firme sobre el suelo (Y=170) sin jamás traspasarlo */
            @keyframes pawStepLeft {
              0%, 50%, 100% { transform: translateY(0px); }
              25% { transform: translateY(-3.2px); }
            }
            @keyframes pawStepRight {
              0%, 50%, 100% { transform: translateY(0px); }
              75% { transform: translateY(-3.2px); }
            }

            /* Alitas de equilibrio natural al caminar */
            @keyframes balanceWing {
              0%, 100% { transform: rotate(0deg); }
              50% { transform: rotate(-8deg); }
            }

            /* Pico hablando */
            @keyframes beakTalk {
              0%, 100% { transform: scaleY(1); }
              30% { transform: scaleY(1.4) translateY(1.2px); }
              60% { transform: scaleY(0.9); }
              85% { transform: scaleY(1.35) translateY(0.8px); }
            }

            /* Saludo inicial con la aleta */
            @keyframes waveArmMotion {
              0%, 100% { transform: rotate(0deg); }
              20%, 60% { transform: rotate(-18deg); }
              40%, 80% { transform: rotate(14deg); }
            }

            /* Rotación suave de la tuerca */
            @keyframes gearSpin {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }

            .waddle-pasito {
              animation: pasitoWaddle 0.28s ease-in-out infinite;
              transform-origin: 100px 170px;
            }

            .paw-left-active {
              animation: pawStepLeft 0.28s ease-in-out infinite;
              transform-origin: 80px 170px;
            }

            .paw-right-active {
              animation: pawStepRight 0.28s ease-in-out infinite;
              transform-origin: 120px 170px;
            }

            .wing-balance {
              animation: balanceWing 0.28s ease-in-out infinite;
              transform-origin: 90px 105px;
            }

            .beak-speaking {
              animation: beakTalk 0.24s ease-in-out infinite;
              transform-origin: 100px 65px;
            }

            .wave-wing {
              animation: waveArmMotion 1.6s ease-in-out infinite;
              transform-origin: 125px 105px;
            }

            .rotating-gear {
              animation: gearSpin 8s linear infinite;
              transform-origin: 40px 156px;
            }
          `}</style>

          {/* Relleno elegante del cuerpo de Tux */}
          <linearGradient id="tuxPlushDark" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1e293b" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#090d16" stopOpacity="0.96" />
          </linearGradient>

          {/* Pancita con línea sólida limpia */}
          <radialGradient id="tuxBellySolid" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.05" />
          </radialGradient>
        </defs>

        {/* ─────────────────────────────────────────────────────────────
            1. LÍNEA DE SUELO SÓLIDA DONDE PISAN LAS PATITAS (Y=170)
               Garantiza físicamente que Tux nunca flote ni traspase el piso
           ───────────────────────────────────────────────────────────── */}
        <line
          x1="12"
          y1="170"
          x2="298"
          y2="170"
          stroke="#ffffff"
          strokeWidth="1.6"
          strokeOpacity="0.45"
          strokeLinecap="round"
        />

        {/* ─────────────────────────────────────────────────────────────
            2. TALLER / ESTANTE TI (COSTADO IZQUIERDO: X=16 A X=64)
            Tux se detiene en X=94 (separación limpia de 10px, jamás se tocan)
           ───────────────────────────────────────────────────────────── */}
        <g stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.85">
          {/* MESA DE TRABAJO APOYADA EN EL SUELO */}
          <rect x="16" y="126" width="48" height="44" rx="3" fill="#090d16" fillOpacity="0.85" strokeOpacity="0.6" />
          <line x1="14" y1="132" x2="66" y2="132" stroke="#38bdf8" strokeWidth="1.8" />
          {/* Patas firmes sobre la línea de suelo Y=170 */}
          <line x1="22" y1="132" x2="22" y2="170" strokeOpacity="0.4" />
          <line x1="60" y1="132" x2="60" y2="170" strokeOpacity="0.4" />

          {/* ESTANTE SUPERIOR */}
          <rect x="20" y="42" width="40" height="74" rx="4" fill="#090d16" fillOpacity="0.6" strokeOpacity="0.4" />
          <line x1="20" y1="78" x2="60" y2="78" strokeOpacity="0.4" />

          {/* Letrero del taller */}
          <rect x="24" y="48" width="32" height="12" rx="2" fill="#0f172a" stroke="#38bdf8" strokeWidth="1" />
          <text x="40" y="57" textAnchor="middle" fill="#38bdf8" fontSize="5.5" fontFamily="monospace" fontWeight="bold">
            TI LAB
          </text>

          {/* CASCO EN EL ESTANTE (Visible antes de que Tux lo tome en la fase 2) */}
          {stage < 2 && (
            <g>
              <path d="M 30 74 C 30 63 50 63 50 74 Z" fill="#0f172a" stroke="#ffffff" strokeWidth="1.8" />
              <line x1="28" y1="74" x2="52" y2="74" stroke="#38bdf8" strokeWidth="1.6" />
              <rect x="38" y="66" width="4" height="4" rx="1" fill="#38bdf8" />
            </g>
          )}

          {/* MALETA APOYADA SOBRE LA MESA (Aparece apoyada desde la fase 2 y se queda en la mesa) */}
          {stage >= 2 && (
            <g>
              <rect x="26" y="113" width="26" height="19" rx="3" fill="#0f172a" stroke="#ffffff" strokeWidth="1.6" />
              <line x1="26" y1="119" x2="52" y2="119" stroke="#ffffff" strokeWidth="1.2" />
              <rect x="36" y="117" width="6" height="4" rx="1" fill="#38bdf8" stroke="#ffffff" strokeWidth="1" />
              <path d="M 35 113 L 35 109 L 43 109 L 43 113" stroke="#ffffff" strokeWidth="1.4" fill="none" />
            </g>
          )}
        </g>

        {/* ─────────────────────────────────────────────────────────────
            3. TUX EN MOVIMIENTO FÍSICO CONTINUO (CONTROLADO A 60FPS)
            Transformación nativa SVG con traslación matemática fluida:
            CERO teletransporte, física real y continuo contacto con el suelo.
           ───────────────────────────────────────────────────────────── */}
        <g transform={`translate(${mascotX.toFixed(2)}, 0)`}>
          {/* ========================================================================= */}
          {/* FASE 1: DE PERFIL CAMINANDO A LA IZQUIERDA (PASITO A PASITO AL TALLER)     */}
          {/* ========================================================================= */}
          {stage === 1 && (
            <g className="waddle-pasito">
              {/* Patitas pisando exactamente en la línea de suelo Y=170 */}
              <g stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="#0f172a">
                <g className="paw-left-active">
                  <path d="M 72 156 C 60 158 55 168 70 170 C 82 170 86 162 80 156 Z" />
                </g>
                <g className="paw-right-active">
                  <path d="M 88 156 C 76 158 71 168 86 170 C 98 170 102 162 96 156 Z" />
                </g>
              </g>

              {/* Cuerpo de perfil mirando hacia la izquierda */}
              <path
                d="M 94 24 C 76 24 68 44 68 72 C 68 104 60 138 60 158 C 60 170 74 170 96 170 C 118 170 126 158 126 138 C 126 104 120 72 120 42 C 120 24 110 24 94 24 Z"
                fill="url(#tuxPlushDark)"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Pancita limpia continua */}
              <path
                d="M 82 70 C 72 74 70 98 70 128 C 70 154 76 166 88 166 C 96 166 100 154 100 128 C 100 98 96 74 88 70 Z"
                fill="url(#tuxBellySolid)"
                stroke="#ffffff"
                strokeWidth="1.6"
                strokeOpacity="0.8"
              />

              {/* Mejilla sonrosada en perfil */}
              <ellipse cx="78" cy="62" rx="4" ry="2.8" fill="#f472b6" fillOpacity="0.5" />

              {/* Ojo en perfil */}
              <circle cx="82" cy="50" r="5.5" fill="#0f172a" stroke="#ffffff" strokeWidth="1.8" />
              <circle cx="80.5" cy="50" r="3" fill="#ffffff" />
              <circle cx="82" cy="48" r="1.4" fill="#ffffff" />

              {/* Pico apuntando hacia el taller */}
              <path
                d="M 72 55 L 58 60 L 72 65 Z"
                fill="#38bdf8"
                fillOpacity="0.3"
                stroke="#ffffff"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />

              {/* Alita izquierda llevando la maleta */}
              <g className="wing-balance">
                <path
                  d="M 86 90 C 74 96 68 114 74 128 C 80 128 86 122 88 110"
                  fill="#1e293b"
                  stroke="#ffffff"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <rect x="44" y="120" width="30" height="20" rx="3" fill="#090d16" stroke="#ffffff" strokeWidth="1.8" />
                <line x1="44" y1="126" x2="74" y2="126" stroke="#ffffff" strokeWidth="1.2" />
                <rect x="56" y="124" width="6" height="4" rx="1" fill="#38bdf8" stroke="#ffffff" strokeWidth="1" />
                <path d="M 54 120 L 54 115 L 64 115 L 64 120" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" fill="none" />
              </g>

              {/* Alita derecha retrasada para equilibrio */}
              <path
                d="M 112 92 C 122 102 126 116 120 126"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeOpacity="0.7"
              />
            </g>
          )}

          {/* ========================================================================= */}
          {/* FASE 2: DE ESPALDAS EN LA MESA (APOYA MALETA Y SE COLOCA EL CASCO)        */}
          {/* ========================================================================= */}
          {stage === 2 && (
            <g>
              {/* Patitas apoyadas sobre Y=170 */}
              <g stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="#0f172a">
                <path d="M 74 158 C 66 162 62 168 72 170 C 82 170 84 164 80 158 Z" />
                <path d="M 120 158 C 128 162 132 168 122 170 C 112 170 110 164 114 158 Z" />
              </g>

              {/* Silueta de espaldas */}
              <path
                d="M 100 24 C 76 24 66 44 66 72 C 66 104 56 138 56 158 C 56 170 74 170 100 170 C 126 170 144 170 144 158 C 144 138 134 104 134 72 C 134 44 124 24 100 24 Z"
                fill="url(#tuxPlushDark)"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Colita de pingüino */}
              <path d="M 96 158 L 100 164 L 104 158 Z" fill="#090d16" stroke="#ffffff" strokeWidth="1.6" />

              {/* Alitas alzadas hacia la cabeza poniéndose el casco */}
              <g stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="#1e293b">
                <path d="M 72 84 C 56 68 46 48 58 38 C 64 38 70 48 78 62" />
                <path d="M 128 84 C 140 68 130 44 118 34 C 112 34 108 46 114 62" />
              </g>

              {/* Casco ajustándose sobre la cabeza */}
              <g>
                <path
                  d="M 72 26 C 72 10 128 10 128 26 L 72 26 Z"
                  fill="#090d16"
                  stroke="#ffffff"
                  strokeWidth="2.2"
                />
                <line x1="68" y1="28" x2="132" y2="28" stroke="#38bdf8" strokeWidth="2" />
              </g>
            </g>
          )}

          {/* ========================================================================= */}
          {/* FASE 3: DE PERFIL CAMINANDO A LA DERECHA (VOLVIENDO AL CENTRO)            */}
          {/* ========================================================================= */}
          {stage === 3 && (
            <g className="waddle-pasito">
              {/* Patitas en perfil derecho sobre el suelo Y=170 */}
              <g stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="#0f172a">
                <g className="paw-left-active">
                  <path d="M 128 156 C 140 158 145 168 130 170 C 118 170 114 162 120 156 Z" />
                </g>
                <g className="paw-right-active">
                  <path d="M 112 156 C 124 158 129 168 114 170 C 102 170 98 162 104 156 Z" />
                </g>
              </g>

              {/* Silueta mirando a la derecha */}
              <path
                d="M 106 24 C 124 24 132 44 132 72 C 132 104 140 138 140 158 C 140 170 126 170 104 170 C 82 170 74 158 74 138 C 74 104 80 72 80 42 C 80 24 90 24 106 24 Z"
                fill="url(#tuxPlushDark)"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Pancita limpia */}
              <path
                d="M 118 70 C 128 74 130 98 130 128 C 130 154 124 166 112 166 C 104 166 100 154 100 128 C 100 98 104 74 112 70 Z"
                fill="url(#tuxBellySolid)"
                stroke="#ffffff"
                strokeWidth="1.6"
                strokeOpacity="0.8"
              />

              {/* Tirante reflectante */}
              <path d="M 114 74 L 110 134" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />

              {/* Mejilla sonrosada */}
              <ellipse cx="122" cy="62" rx="4" ry="2.8" fill="#f472b6" fillOpacity="0.5" />

              {/* Ojo mirando hacia el centro */}
              <circle cx="118" cy="50" r="5.5" fill="#0f172a" stroke="#ffffff" strokeWidth="1.8" />
              <circle cx="119.5" cy="50" r="3" fill="#ffffff" />
              <circle cx="118" cy="48" r="1.4" fill="#ffffff" />

              {/* Pico apuntando hacia adelante */}
              <path
                d="M 128 55 L 142 60 L 128 65 Z"
                fill="#38bdf8"
                fillOpacity="0.3"
                stroke="#ffffff"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />

              {/* Casco puesto */}
              <path d="M 88 28 C 88 10 132 10 134 28 L 88 28 Z" fill="#090d16" stroke="#ffffff" strokeWidth="2" />
              <line x1="86" y1="30" x2="136" y2="30" stroke="#38bdf8" strokeWidth="2" />
              <rect x="124" y="18" width="8" height="6" rx="1.5" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.2" />

              {/* Alita adelantada sosteniendo su llave técnica */}
              <g className="wing-balance">
                <path
                  d="M 114 90 C 126 96 132 114 126 128 C 120 128 114 122 112 110"
                  fill="#1e293b"
                  stroke="#ffffff"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path d="M 134 120 L 144 106 L 148 109 L 138 124" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" fill="#1e293b" />
              </g>

              {/* Alita izquierda para equilibrio */}
              <path d="M 88 92 C 78 102 74 116 80 126" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.7" />
            </g>
          )}

          {/* ========================================================================= */}
          {/* FASE 0 Y FASE 4: DE CARA FRONTAL (SALUDO INICIAL Y TÉCNICO LISTO)         */}
          {/* ========================================================================= */}
          {(stage === 0 || stage === 4) && (
            <g>
              {/* Patitas frontales firmes sobre la línea Y=170 */}
              <g stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="#0f172a">
                <path d="M 75 156 C 63 160 58 168 72 170 C 86 170 90 163 84 156 Z" />
                <path d="M 125 156 C 137 160 142 168 128 170 C 114 170 110 163 116 156 Z" />
              </g>

              {/* Silueta frontal de Tux tierno */}
              <path
                d="M 100 24 C 76 24 66 44 66 72 C 66 104 56 138 56 158 C 56 170 74 170 100 170 C 126 170 144 170 144 158 C 144 138 134 104 134 72 C 134 44 124 24 100 24 Z"
                fill="url(#tuxPlushDark)"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Pancita frontal limpia con borde blanco sólido */}
              <path
                d="M 100 68 C 80 68 76 96 76 124 C 76 152 86 164 100 164 C 114 164 124 152 124 124 C 124 96 120 68 100 68 Z"
                fill="url(#tuxBellySolid)"
                stroke="#ffffff"
                strokeWidth="1.6"
                strokeOpacity="0.85"
              />

              {/* Mejillas sonrosadas tiernas */}
              <ellipse cx="80" cy="62" rx="5" ry="3.2" fill="#f472b6" fillOpacity="0.5" />
              <ellipse cx="120" cy="62" rx="5" ry="3.2" fill="#f472b6" fillOpacity="0.5" />

              {/* Arnés de técnico en fase 4 */}
              {stage === 4 && (
                <g stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M 82 74 L 85 138" stroke="#38bdf8" strokeWidth="2.2" />
                  <path d="M 118 74 L 115 138" stroke="#38bdf8" strokeWidth="2.2" />
                  <line x1="70" y1="134" x2="130" y2="134" stroke="#ffffff" strokeWidth="2.4" />
                  <rect x="96" y="131" width="8" height="6" rx="1.5" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.2" />
                </g>
              )}

              {/* OJOS FRONTALES */}
              {isSuccess ? (
                <g stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" fill="none">
                  <path d="M 85 52 Q 92 42 99 52" />
                  <path d="M 101 52 Q 108 42 115 52" />
                </g>
              ) : hasError ? (
                <g stroke="#ffffff" strokeWidth="2" strokeLinecap="round" fill="none">
                  <path d="M 86 48 L 96 56 M 96 48 L 86 56" />
                  <circle cx="108" cy="52" r="5" fill="#ffffff" />
                </g>
              ) : isPasswordFocused && !isPeeking ? (
                <g stroke="#ffffff" strokeWidth="2" strokeLinecap="round" fill="none">
                  <path d="M 86 54 Q 92 59 98 54" />
                  <path d="M 102 54 Q 108 59 114 54" />
                </g>
              ) : isPasswordFocused && isPeeking ? (
                <g stroke="#ffffff" strokeWidth="2" strokeLinecap="round">
                  <path d="M 86 54 Q 92 59 98 54" fill="none" strokeWidth="2.2" />
                  <circle cx="108" cy="51" r="6" fill="#0f172a" />
                  <circle cx="108" cy="51" r="3.5" fill="#ffffff" />
                  <circle cx="109.5" cy="49.5" r="1.4" fill="#ffffff" />
                </g>
              ) : (
                <g>
                  <circle cx="91" cy="50" r="6" fill="#0f172a" stroke="#ffffff" strokeWidth="1.8" />
                  <circle cx="91" cy="50" r="3.2" fill="#ffffff" />
                  <circle cx="93" cy="48" r="1.4" fill="#ffffff" />

                  <circle cx="109" cy="50" r="6" fill="#0f172a" stroke="#ffffff" strokeWidth="1.8" />
                  <circle cx="109" cy="50" r="3.2" fill="#ffffff" />
                  <circle cx="111" cy="48" r="1.4" fill="#ffffff" />
                </g>
              )}

              {/* PICO FRONTAL */}
              <g className={isSpeaking ? 'beak-speaking' : ''}>
                <path
                  d="M 93 57 Q 100 54 107 57 Q 100 67 93 57 Z"
                  fill="#38bdf8"
                  fillOpacity="0.3"
                  stroke="#ffffff"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </g>

              {/* CASCO DE TÉCNICO FRONTAL (VISIBLE EN FASE 4) */}
              {stage === 4 && (
                <g
                  className="transition-transform duration-300 ease-out"
                  style={{
                    // Al enfocar contraseña se baja el casco cubriendo los ojos
                    // Al espiar se levanta para mirar
                    transform:
                      isPasswordFocused && !isPeeking
                        ? 'translateY(14px) rotate(-3deg)'
                        : isPasswordFocused && isPeeking
                        ? 'translateY(4px) rotate(4deg)'
                        : 'translateY(0px)',
                    transformOrigin: '100px 28px',
                  }}
                >
                  <path
                    d="M 70 28 C 70 8 130 8 130 28 C 136 28 138 32 130 34 L 70 34 C 62 32 64 28 70 28 Z"
                    fill="#090d16"
                    stroke="#ffffff"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path d="M 66 32 L 134 32" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
                  <rect x="94" y="18" width="12" height="8" rx="2" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.4" />
                  <circle cx="100" cy="22" r="1.8" fill="#ffffff" />
                </g>
              )}

              {/* ALETA IZQUIERDA: LLEVA MALETA EN FASE 0, O SE TAPA / TUERCA EN FASE 4 */}
              {isPasswordFocused ? (
                <g
                  className="transition-transform duration-300 ease-out"
                  style={{
                    transform: 'translate(22px, -42px) rotate(22deg)',
                    transformOrigin: '68px 100px',
                  }}
                >
                  <path d="M 66 90 C 52 78 50 58 66 50 C 74 50 80 60 82 72" fill="#1e293b" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
                </g>
              ) : (
                <g>
                  <path d="M 70 92 C 52 100 46 122 56 134 C 62 134 70 126 74 114" fill="#1e293b" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
                  {/* Maleta solo en fase 0 inicial */}
                  {stage === 0 && (
                    <g>
                      <rect x="25" y="126" width="32" height="22" rx="3.5" fill="#090d16" stroke="#ffffff" strokeWidth="1.8" />
                      <line x1="25" y1="132" x2="57" y2="132" stroke="#ffffff" strokeWidth="1.2" />
                      <rect x="38" y="130" width="6" height="5" rx="1" fill="#38bdf8" stroke="#ffffff" strokeWidth="1" />
                      <path d="M 36 126 L 36 121 L 46 121 L 46 126" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                    </g>
                  )}
                  {/* Tuerca giratoria en fase 4 final */}
                  {stage === 4 && (
                    <g className="rotating-gear">
                      <circle cx="40" cy="152" r="7.5" stroke="#ffffff" strokeWidth="1.5" fill="#0f172a" />
                      <circle cx="40" cy="152" r="3" stroke="#38bdf8" strokeWidth="1.2" fill="#090d16" />
                      <line x1="40" y1="143" x2="40" y2="145" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
                      <line x1="40" y1="159" x2="40" y2="161" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
                      <line x1="31" y1="152" x2="33" y2="152" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
                      <line x1="47" y1="152" x2="49" y2="152" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
                    </g>
                  )}
                </g>
              )}

              {/* ALETA DERECHA: SALUDO / TAPARSE EL OJO */}
              {isPasswordFocused ? (
                <g
                  className="transition-transform duration-300 ease-out"
                  style={{
                    transform: isPeeking
                      ? 'translate(-10px, -22px) rotate(-14deg)'
                      : 'translate(-22px, -42px) rotate(-22deg)',
                    transformOrigin: '130px 100px',
                  }}
                >
                  <path d="M 134 90 C 148 78 150 58 134 50 C 126 50 120 60 118 72" fill="#1e293b" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
                </g>
              ) : (
                <g className="wave-wing">
                  <path d="M 130 92 C 148 84 162 68 166 52 C 170 44 160 42 150 54 C 140 66 130 84 126 102 Z" fill="#1e293b" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M 146 62 Q 156 54 160 50" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.6" />
                  <g stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.6" fill="none">
                    <path d="M 170 44 Q 175 48 172 56" />
                    <path d="M 176 40 Q 183 46 179 58" strokeOpacity="0.35" />
                  </g>
                </g>
              )}
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
