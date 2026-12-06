'use client';
// src/frontend/context/QueryProvider.tsx
// Proveedor global de TanStack Query con política de caché de alto rendimiento
// Skill: react-modernization

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // 5 minutos de staleTime: Los datos se devuelven instantáneamente desde caché en 0ms
            staleTime: 1000 * 60 * 5,
            // 30 minutos de retención en memoria (gcTime) para evitar descargas al alternar entre módulos
            gcTime: 1000 * 60 * 30,
            // Desactivar refetch agresivo al hacer foco en la ventana del navegador
            refetchOnWindowFocus: false,
            // Evitar saturación al reconectar
            refetchOnReconnect: false,
            // 1 reintento rápido en caso de fallo esporádico
            retry: 1,
          },
        },
      })
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
