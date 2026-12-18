import { QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { crearQueryClient } from './queryClient'

/**
 * Proveedor de consultas y caché en memoria del navegador.
 *
 * Se monta dentro de `<RequiereSesion>`, así al cerrar o vencer la sesión se
 * desmonta y descarta automáticamente toda la caché de esa sesión.
 */
export function ProveedorConsultas({ children }: { children: ReactNode }) {
  const [client] = useState(crearQueryClient)
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
