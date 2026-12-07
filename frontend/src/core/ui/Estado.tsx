import type { ReactNode } from 'react'
import estilos from './Estado.module.css'

// Mensajes de estado reutilizables (cargando, vacío, error) para que todas las
// pantallas se vean y se comporten igual.

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <div className={estilos.estado} role="status" aria-live="polite">
      <span className={estilos.spinner} aria-hidden="true" />
      {texto}
    </div>
  )
}

export function MensajeVacio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className={estilos.estado}>
      <h2 className={estilos.titulo}>{titulo}</h2>
      {children && <p className={estilos.detalle}>{children}</p>}
    </div>
  )
}

export function MensajeError({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className={`${estilos.estado} ${estilos.error}`} role="alert">
      <h2 className={estilos.titulo}>{titulo}</h2>
      {children && <p className={estilos.detalle}>{children}</p>}
    </div>
  )
}
