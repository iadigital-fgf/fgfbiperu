import { Route, Routes } from 'react-router'
import { NoEncontrado } from '@/core/layout/NoEncontrado'
import { PaginaCosecha } from './cosecha/PaginaCosecha'
import { InicioCampo } from './paginas/InicioCampo'

/**
 * Sub-rutas del sistema Campo (relativas a /campo).
 * Cada reporte nuevo suma una <Route path="<id-seccion>" ... /> acá.
 */
export default function RutasCampo() {
  return (
    <Routes>
      <Route index element={<InicioCampo />} />
      <Route path="cosecha" element={<PaginaCosecha />} />
      <Route path="*" element={<NoEncontrado />} />
    </Routes>
  )
}
