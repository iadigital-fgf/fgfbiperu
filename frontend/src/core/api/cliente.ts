// Cliente HTTP único de la app. Todas las llamadas a la API pasan por acá, así
// el manejo de sesión (cookie) y de errores (401, 403) se resuelve en un solo
// lugar cuando se sume el login.
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiGet<T>(ruta: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API_BASE}${ruta}`, { credentials: 'include', signal })
  if (!res.ok) throw new ApiError(res.status, `Error ${res.status} al consultar ${ruta}`)
  return (await res.json()) as T
}
