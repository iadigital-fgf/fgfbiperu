// Respuestas de la API del reporte de cosecha. Mantener alineados con
// backend/app/sistemas/campo/cosecha/modelos.py (el contrato con la pantalla).
// Las fechas llegan como texto "AAAA-MM-DD" y los momentos como ISO en UTC.

export type TipoPeriodo = 'dia' | 'semana' | 'mes' | 'trimestre' | 'semestre' | 'campania'

export interface Periodo {
  tipo: TipoPeriodo
  desde: string
  hasta: string
  /** Hoy en la zona horaria de los campos (Perú). */
  hoy: string
}

/** Filtros opcionales. null = todos. */
export interface FiltrosKilos {
  etapa: string | null
  modulo: string | null
  lote: number | null
}

export interface ModuloFiltro {
  modulo: string | null
  lotes: (number | null)[]
}

export interface EtapaFiltro {
  etapa: string | null
  modulos: ModuloFiltro[]
}

/** Catálogo para los filtros: solo lo que tiene datos. */
export interface Filtros {
  etapas: EtapaFiltro[]
  fecha_min: string | null
  fecha_max: string | null
  leido_en: string
}

export interface KilosEtapa {
  etapa: string | null
  kilos: number
  jabas?: number
}

export interface KilosModulo {
  etapa: string | null
  modulo: string | null
  kilos: number
  jabas?: number
}

export interface KilosLote {
  etapa: string | null
  modulo: string | null
  lote: number | null
  kilos: number
  jabas?: number
}

export interface ReporteKilos {
  desde: string
  hasta: string
  filtros: FiltrosKilos
  /** Kilos teóricos (jabas × peso fijo por jaba); las jabas son el dato registrado. */
  total_kilos: number
  total_jabas?: number
  por_etapa: KilosEtapa[]
  por_modulo: KilosModulo[]
  por_lote: KilosLote[]
  /** Última fecha con datos en la tabla (sin filtros), o null si está vacía. */
  ultima_fecha_con_datos: string | null
  /** Cuándo se leyeron los datos de Fabric (UTC). */
  leido_en: string
}
