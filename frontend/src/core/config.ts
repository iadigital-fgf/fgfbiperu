// Configuración pública del frontend (variables VITE_*, se incrustan en el build).
// Acá nunca va un secreto: todo lo que está en el frontend lo puede ver cualquiera.
export const config = {
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '',
  dominio: import.meta.env.VITE_DOMINIO_PERMITIDO ?? 'fgftrapani.com',
} as const
