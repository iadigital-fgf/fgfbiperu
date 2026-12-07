import { Link } from 'react-router'
import { useMenu } from '@/core/layout/menuContexto'
import { Cargando, MensajeError, MensajeVacio } from '@/core/ui/Estado'
import { Pagina } from '@/core/ui/Pagina'
import estilos from './InicioPortal.module.css'

/** Página de inicio: una tarjeta por cada sistema que el usuario puede ver. */
export function InicioPortal() {
  const menu = useMenu()

  return (
    <Pagina titulo="Inicio" subtitulo="Elegí un sistema para ver sus reportes.">
      {menu.estado === 'cargando' && <Cargando />}
      {menu.estado === 'error' && (
        <MensajeError titulo="No se pudo conectar con el servidor">
          Revisá tu conexión y recargá la página.
        </MensajeError>
      )}
      {menu.estado === 'listo' && menu.sistemas.length === 0 && (
        <MensajeVacio titulo="No tenés sistemas habilitados">
          Pedile acceso al área de Sistemas.
        </MensajeVacio>
      )}
      {menu.estado === 'listo' && menu.sistemas.length > 0 && (
        <ul className={estilos.tarjetas}>
          {menu.sistemas.map((s) => (
            <li key={s.id}>
              <Link to={`/${s.id}`} className={estilos.tarjeta}>
                <span className={estilos.nombre}>{s.nombre}</span>
                <span className={estilos.descripcion}>{s.descripcion}</span>
                <span className={estilos.cantidad}>
                  {s.secciones.length === 0
                    ? 'Sin reportes todavía'
                    : `${s.secciones.length} ${s.secciones.length === 1 ? 'reporte' : 'reportes'}`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Pagina>
  )
}
