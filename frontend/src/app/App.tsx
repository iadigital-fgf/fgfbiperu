import { RouterProvider } from 'react-router'
import { ProveedorMenu } from '@/core/layout/ProveedorMenu'
import { IDS_SISTEMAS } from './registro'
import { router } from './rutas'

// Raíz de la app: proveedores globales + router. En el paso del login se suma
// acá el proveedor de sesión.
export function App() {
  return (
    <ProveedorMenu idsConCodigo={IDS_SISTEMAS}>
      <RouterProvider router={router} />
    </ProveedorMenu>
  )
}
