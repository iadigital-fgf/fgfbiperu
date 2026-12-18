import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './cliente'

/**
 * Crea el cliente de caché del navegador.
 *
 * - `staleTime` de 5 min: volver a un período o filtro recién visto es instantáneo
 *   (los datos de Fabric se recalculan una vez por día y el backend cachea 15 min).
 * - No reintenta errores 4xx (401 sesión vencida, 403 permisos, 422 rango inválido).
 */
export function crearQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000,
        gcTime: 30 * 60 * 1000,
        refetchOnWindowFocus: false,
        retry(intentos, error) {
          if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
            return false
          }
          return intentos < 1
        },
      },
    },
  })
}
