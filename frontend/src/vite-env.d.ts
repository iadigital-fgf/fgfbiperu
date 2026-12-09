/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  /** Client ID de OAuth de Google (no es secreto). */
  readonly VITE_GOOGLE_CLIENT_ID?: string
  /** Dominio de Google Workspace sugerido en el selector de cuentas. */
  readonly VITE_DOMINIO_PERMITIDO?: string
}
