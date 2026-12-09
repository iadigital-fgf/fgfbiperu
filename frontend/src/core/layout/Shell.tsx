import { useState, type MouseEvent } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useSesion, useUsuario } from '@/core/auth/sesionContexto'
import { useMenu } from './menuContexto'
import estilos from './Shell.module.css'

/**
 * Estructura común del portal: barra superior, menú lateral y el contenido de
 * la ruta actual. En pantallas chicas el menú se abre con el botón ☰.
 */
export function Shell() {
  const [menuAbierto, setMenuAbierto] = useState(false)

  // En el celular, elegir una opción del menú lo cierra.
  const cerrarAlNavegar = (e: MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('a')) setMenuAbierto(false)
  }

  return (
    <div className={estilos.shell}>
      <header className={estilos.barra}>
        <button
          type="button"
          className={estilos.botonMenu}
          aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={menuAbierto}
          aria-controls="menu-principal"
          onClick={() => setMenuAbierto((v) => !v)}
        >
          ☰
        </button>
        <NavLink to="/" className={estilos.marca}>
          Centro de Reportería
        </NavLink>
        <MenuUsuario />
      </header>

      <nav
        id="menu-principal"
        className={`${estilos.menu} ${menuAbierto ? estilos.menuAbierto : ''}`}
        aria-label="Menú principal"
        onClick={cerrarAlNavegar}
      >
        <MenuSistemas />
      </nav>
      {menuAbierto && (
        <div className={estilos.velo} onClick={() => setMenuAbierto(false)} aria-hidden="true" />
      )}

      <main className={estilos.contenido}>
        <Outlet />
      </main>
    </div>
  )
}

function MenuUsuario() {
  const usuario = useUsuario()
  const { cerrarSesion } = useSesion()
  const inicial = usuario.nombre.trim().charAt(0).toUpperCase() || '?'

  return (
    <div className={estilos.usuario}>
      {usuario.foto ? (
        <img
          src={usuario.foto}
          alt=""
          className={estilos.avatar}
          width={32}
          height={32}
          referrerPolicy="no-referrer"
        />
      ) : (
        <span className={estilos.avatar} aria-hidden="true">
          {inicial}
        </span>
      )}
      <span className={estilos.nombreUsuario} title={usuario.email}>
        {usuario.nombre}
      </span>
      <button type="button" className={estilos.salir} onClick={() => void cerrarSesion()}>
        Salir
      </button>
    </div>
  )
}

function MenuSistemas() {
  const menu = useMenu()

  if (menu.estado === 'cargando') return <p className={estilos.menuNota}>Cargando…</p>
  if (menu.estado === 'error') return <p className={estilos.menuNota}>No se pudo cargar el menú.</p>
  if (menu.sistemas.length === 0) {
    return <p className={estilos.menuNota}>No tenés sistemas habilitados.</p>
  }

  const claseEnlace = ({ isActive }: { isActive: boolean }) =>
    `${estilos.enlace} ${isActive ? estilos.activo : ''}`

  return (
    <ul className={estilos.lista}>
      <li>
        <NavLink to="/" end className={claseEnlace}>
          Inicio
        </NavLink>
      </li>
      {menu.sistemas.map((sistema) => (
        <li key={sistema.id}>
          <NavLink to={`/${sistema.id}`} end className={claseEnlace}>
            {sistema.nombre}
          </NavLink>
          {sistema.secciones.length > 0 && (
            <ul className={estilos.sublista}>
              {sistema.secciones.map((seccion) => (
                <li key={seccion.id}>
                  <NavLink to={`/${sistema.id}/${seccion.id}`} className={claseEnlace}>
                    {seccion.nombre}
                  </NavLink>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  )
}
