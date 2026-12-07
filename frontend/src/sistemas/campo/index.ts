import type { SistemaFrontend } from '@/core/sistema'

/**
 * Manifiesto del sistema Campo. Es lo único que el resto de la app importa de
 * esta carpeta; el código de sus pantallas se descarga recién al entrar.
 */
export const campo: SistemaFrontend = {
  id: 'campo',
  cargar: () => import('./Rutas'),
}
