// Tipos de las respuestas del portal. Mantener alineados con
// backend/app/portal/schemas.py.

export interface Salud {
  status: string
  version: string
}

export interface MenuSeccion {
  id: string
  nombre: string
  descripcion: string
}

export interface MenuSistema {
  id: string
  nombre: string
  descripcion: string
  secciones: MenuSeccion[]
}

export interface Usuario {
  email: string
  nombre: string
  foto: string | null
}
