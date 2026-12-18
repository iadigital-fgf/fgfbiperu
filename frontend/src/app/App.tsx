import { MantineProvider } from '@mantine/core'
import { DatesProvider } from '@mantine/dates'
import 'dayjs/locale/es'
import { RouterProvider } from 'react-router'
import { ProveedorConsultas } from '@/core/api/ProveedorConsultas'
import { ProveedorSesion } from '@/core/auth/ProveedorSesion'
import { RequiereSesion } from '@/core/auth/RequiereSesion'
import { ProveedorMenu } from '@/core/layout/ProveedorMenu'
import { tema } from '@/core/ui/tema'
import { SISTEMAS } from './registro'
import { router } from './rutas'

// Raíz de la app. Mantine envuelve todo (también el login) para que la estética sea una
// sola. Sin sesión se muestra el login; con sesión, la caché de consultas, el menú y el portal.
export function App() {
  return (
    <MantineProvider theme={tema} defaultColorScheme="light">
      {/* Calendarios en español, con la semana de lunes a domingo (igual que el backend). */}
      <DatesProvider settings={{ locale: 'es', firstDayOfWeek: 1 }}>
        <ProveedorSesion>
          <RequiereSesion>
            <ProveedorConsultas>
              <ProveedorMenu sistemas={SISTEMAS}>
                <RouterProvider router={router} />
              </ProveedorMenu>
            </ProveedorConsultas>
          </RequiereSesion>
        </ProveedorSesion>
      </DatesProvider>
    </MantineProvider>
  )
}
