import { createBrowserRouter, type RouteObject } from 'react-router'
import { ErrorRuta } from '@/core/layout/ErrorRuta'
import { NoEncontrado } from '@/core/layout/NoEncontrado'
import { Shell } from '@/core/layout/Shell'
import { Cargando } from '@/core/ui/Estado'
import { InicioPortal } from '@/portal/InicioPortal'
import { SISTEMAS } from './registro'

// Cada sistema registrado obtiene /<id>/* y se carga en forma perezosa: su código
// se descarga recién cuando el usuario entra a él.
const rutasSistemas: RouteObject[] = SISTEMAS.map((sistema) => ({
  path: `${sistema.id}/*`,
  lazy: async () => ({ Component: (await sistema.cargar()).default }),
}))

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Shell,
    // Respaldo si falla el propio Shell
    errorElement: <ErrorRuta />,
    // Al entrar directo a /<sistema>/..., mientras se descarga el código de ese sistema.
    hydrateFallbackElement: <Cargando />,
    children: [
      {
        // Los errores de una pantalla se muestran dentro del portal: el menú sigue disponible.
        errorElement: <ErrorRuta />,
        children: [
          { index: true, Component: InicioPortal },
          ...rutasSistemas,
          { path: '*', Component: NoEncontrado },
        ],
      },
    ],
  },
])
