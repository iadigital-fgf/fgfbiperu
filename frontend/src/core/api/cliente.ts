// Cliente HTTP único de la app. Todas las llamadas a la API pasan por acá:
// la cookie de sesión viaja sola (credentials: 'include') y un 401 avisa a la
// capa de sesión para que muestre el login.
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

let alPerderSesion: (() => void) | null = null

/** Registra qué hacer cuando la API responde 401 (lo usa el proveedor de sesión). */
export function registrarAlPerderSesion(fn: (() => void) | null): void {
  alPerderSesion = fn
}

async function pedir<T>(ruta: string, init: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${ruta}`, { credentials: 'include', ...init })
  if (!res.ok) {
    if (res.status === 401) alPerderSesion?.()
    throw new ApiError(res.status, await mensajeDeError(res))
  }
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

/**
 * Usa el mensaje del backend ("detail") si viene uno legible: texto, o la lista estándar
 * de errores de validación de FastAPI ([{ "msg": "..." }, ...]), de la que toma el primero.
 */
async function mensajeDeError(res: Response): Promise<string> {
  try {
    const cuerpo: unknown = await res.json()
    if (cuerpo && typeof cuerpo === 'object' && 'detail' in cuerpo) {
      const { detail } = cuerpo as { detail: unknown }
      if (typeof detail === 'string') return detail
      if (Array.isArray(detail)) {
        const primero: unknown = detail[0]
        if (primero && typeof primero === 'object' && 'msg' in primero) {
          const { msg } = primero as { msg: unknown }
          if (typeof msg === 'string') return msg
        }
      }
    }
  } catch {
    // respuesta sin JSON: se usa el mensaje genérico
  }
  return `Error ${res.status}`
}

export function apiGet<T>(ruta: string, signal?: AbortSignal): Promise<T> {
  return pedir<T>(ruta, { signal })
}

export function apiPost<T>(ruta: string, cuerpo?: unknown): Promise<T> {
  return pedir<T>(ruta, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo ?? {}),
  })
}
