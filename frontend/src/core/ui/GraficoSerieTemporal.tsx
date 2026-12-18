import { useMemo, type Ref } from 'react'
import type { ControlGrafico } from './echartsMotor'
import { LienzoGrafico } from './LienzoGrafico'
import { armarOpcionSerieTemporal, type PuntoSerieTemporal } from './opcionesGraficos'

export type { PuntoSerieTemporal } from './opcionesGraficos'

/**
 * Gráfico de evolución temporal sobre Apache ECharts: barras diarias + línea opcional
 * (p. ej. promedio móvil de 7 días) + `dataZoom` deslizable y táctil para campañas largas.
 */
export function GraficoSerieTemporal({
  puntos,
  unidad,
  nombreBarras,
  nombreLinea,
  alto = 320,
  conZoom,
  ref,
}: {
  puntos: readonly PuntoSerieTemporal[]
  unidad: string
  nombreBarras: string
  nombreLinea?: string
  alto?: number
  conZoom?: boolean
  ref?: Ref<ControlGrafico>
}) {
  const opcion = useMemo(
    () => armarOpcionSerieTemporal(puntos, { unidad, nombreBarras, nombreLinea, conZoom }),
    [puntos, unidad, nombreBarras, nombreLinea, conZoom],
  )

  return <LienzoGrafico ref={ref} opcion={opcion} alto={alto} />
}
