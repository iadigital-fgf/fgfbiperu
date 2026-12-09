import { useEffect, useRef, useState } from 'react'
import { config } from '@/core/config'
import { cargarGoogle } from './google'
import { useSesion } from './sesionContexto'
import estilos from './PaginaLogin.module.css'

/** Pantalla de ingreso con el botón oficial de Google. */
export function PaginaLogin({ aviso }: { aviso?: string }) {
  const { iniciarSesion } = useSesion()
  const contenedorBoton = useRef<HTMLDivElement>(null)
  const [ingresando, setIngresando] = useState(false)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)

  useEffect(() => {
    if (!config.googleClientId) return
    let vigente = true
    cargarGoogle()
      .then((google) => {
        if (!vigente || !contenedorBoton.current) return
        google.initialize({
          client_id: config.googleClientId,
          hd: config.dominio,
          ux_mode: 'popup',
          callback: ({ credential }) => {
            setIngresando(true)
            void iniciarSesion(credential).finally(() => setIngresando(false))
          },
        })
        google.renderButton(contenedorBoton.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'rectangular',
          locale: 'es',
          width: 280,
        })
      })
      .catch((e: unknown) => vigente && setErrorCarga(e instanceof Error ? e.message : String(e)))
    return () => {
      vigente = false
    }
  }, [iniciarSesion])

  return (
    <div className={estilos.fondo}>
      <main className={estilos.tarjeta}>
        <img src="/favicon.svg" alt="" className={estilos.logo} width={48} height={48} />
        <h1 className={estilos.titulo}>Centro de Reportería</h1>
        <p className={estilos.texto}>
          Ingresá con tu cuenta de <strong>{config.dominio}</strong>.
        </p>

        {aviso && (
          <p className={estilos.aviso} role="alert">
            {aviso}
          </p>
        )}

        {!config.googleClientId ? (
          <p className={estilos.aviso} role="alert">
            El login no está configurado (falta VITE_GOOGLE_CLIENT_ID).
          </p>
        ) : errorCarga ? (
          <p className={estilos.aviso} role="alert">
            {errorCarga}. Revisá tu conexión y recargá la página.
          </p>
        ) : (
          <div className={estilos.boton} aria-busy={ingresando}>
            <div ref={contenedorBoton} hidden={ingresando} />
            {ingresando && <p className={estilos.texto}>Ingresando…</p>}
          </div>
        )}
      </main>
    </div>
  )
}
