import { useMemo, type Ref } from 'react'
import type { ControlGrafico } from './echartsMotor'
import { LienzoGrafico } from './LienzoGrafico'
import { altoGraficoBarras, armarOpcionBarras, type BarraDato } from './opcionesGraficos'

export type { BarraDato } from './opcionesGraficos'

/**
 * Barras horizontales con Apache ECharts: valor al final de cada barra, tooltip con
 * porcentaje del total y soporte opcional de clic para drill-down.
 *
 * Es un resumen visual: los lectores de pantalla lo saltean y leen la tabla exacta.
 */
export function GraficoBarras({
  datos,
  unidad,
  total,
  anchoEtiquetas = 115,
  textoAccionClick,
  alClickBarra,
  ref,
}: {
  datos: readonly BarraDato[]
  /** Unidad de los valores, p. ej. "kg". */
  unidad: string
  /** Total de referencia para calcular el % de participación en el tooltip. */
  total?: number
  /** Ancho (px) reservado para los nombres de las barras. */
  anchoEtiquetas?: number
  /** Leyenda mostrada en el tooltip cuando una barra es clicable. */
  textoAccionClick?: string
  /** Se dispara al hacer clic en una barra marcada con `clicable: true`. */
  alClickBarra?: (indice: number) => void
  ref?: Ref<ControlGrafico>
}) {
  const opcion = useMemo(
    () => armarOpcionBarras(datos, { unidad, total, anchoEtiquetas, textoAccionClick }),
    [datos, unidad, total, anchoEtiquetas, textoAccionClick],
  )

  return (
    <LienzoGrafico
      ref={ref}
      opcion={opcion}
      alto={altoGraficoBarras(datos.length)}
      alClickElemento={(indice) => {
        if (datos[indice]?.clicable) {
          alClickBarra?.(indice)
        }
      }}
    />
  )
}
