import { useSistema } from '@/core/layout/menuContexto'
import { MensajeVacio } from '@/core/ui/Estado'
import { Pagina } from '@/core/ui/Pagina'

export function InicioCampo() {
  const sistema = useSistema('campo')

  return (
    <Pagina titulo={sistema?.nombre ?? 'Campo'} subtitulo={sistema?.descripcion}>
      {(sistema?.secciones.length ?? 0) === 0 && (
        <MensajeVacio titulo="Todavía no hay reportes disponibles">
          Los reportes de campo se van a sumar a medida que estén listos los datos.
        </MensajeVacio>
      )}
    </Pagina>
  )
}
