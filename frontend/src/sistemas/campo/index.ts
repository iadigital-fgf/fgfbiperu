import { Sprout } from 'lucide-react'
import type { SistemaFrontend } from '@/core/sistema'

/**
 * Manifiesto del sistema Campo. Es lo único que el resto de la app importa de
 * esta carpeta; el código de sus pantallas se descarga recién al entrar.
 */
export const campo: SistemaFrontend = {
  id: 'campo',
  icono: Sprout,
  seccionesDesarrollo: [
    {
      id: 'cosecha',
      nombre: 'Cosecha',
      descripcion: 'Kilos y jabas cosechados por etapa, módulo y lote.',
    },
  ],
  cargar: () => import('./Rutas'),
}
