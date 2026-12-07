import type { ReactNode } from 'react'
import estilos from './Pagina.module.css'

/** Encabezado y contenedor estándar de cada pantalla. */
export function Pagina({
  titulo,
  subtitulo,
  children,
}: {
  titulo: string
  subtitulo?: string
  children?: ReactNode
}) {
  return (
    <section className={estilos.pagina}>
      <header className={estilos.encabezado}>
        <h1 className={estilos.titulo}>{titulo}</h1>
        {subtitulo && <p className={estilos.subtitulo}>{subtitulo}</p>}
      </header>
      {children}
    </section>
  )
}
