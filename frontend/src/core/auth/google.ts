// Carga de Google Identity Services (el botón oficial "Iniciar sesión con Google").
// Se carga recién en la pantalla de login, y una sola vez.

export interface RespuestaCredencial {
  /** ID token (JWT) firmado por Google. Se manda al backend, que lo verifica. */
  credential: string
}

interface GoogleIdentity {
  initialize(opciones: {
    client_id: string
    callback: (respuesta: RespuestaCredencial) => void
    /** Sugiere cuentas de este dominio en el selector. La validación real es del backend. */
    hd?: string
    ux_mode?: 'popup' | 'redirect'
    auto_select?: boolean
    use_fedcm_for_button?: boolean
  }): void
  renderButton(contenedor: HTMLElement, opciones: Record<string, unknown>): void
  disableAutoSelect(): void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } }
  }
}

const URL_SCRIPT = 'https://accounts.google.com/gsi/client'
let carga: Promise<GoogleIdentity> | null = null

export function cargarGoogle(): Promise<GoogleIdentity> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id)
  carga ??= new Promise<GoogleIdentity>((resolver, rechazar) => {
    const script = document.createElement('script')
    script.src = URL_SCRIPT
    script.async = true
    script.onload = () =>
      window.google?.accounts?.id
        ? resolver(window.google.accounts.id)
        : rechazar(new Error('Google Identity Services no se inicializó'))
    script.onerror = () => {
      carga = null // permite reintentar
      rechazar(new Error('No se pudo cargar el login de Google'))
    }
    document.head.appendChild(script)
  })
  return carga
}

/** Evita que Google vuelva a elegir la cuenta sola después de cerrar sesión. */
export function olvidarCuentaGoogle(): void {
  window.google?.accounts?.id?.disableAutoSelect()
}
