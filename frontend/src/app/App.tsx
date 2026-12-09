import { RouterProvider } from 'react-router'
import { ProveedorSesion } from '@/core/auth/ProveedorSesion'
import { RequiereSesion } from '@/core/auth/RequiereSesion'
import { ProveedorMenu } from '@/core/layout/ProveedorMenu'
import { IDS_SISTEMAS } from './registro'
import { router } from './rutas'

// Raíz de la app. Sin sesión se muestra el login; con sesión, el menú y el portal.
export function App() {
  return (
    <ProveedorSesion>
      <RequiereSesion>
        <ProveedorMenu idsConCodigo={IDS_SISTEMAS}>
          <RouterProvider router={router} />
        </ProveedorMenu>
      </RequiereSesion>
    </ProveedorSesion>
  )
}
