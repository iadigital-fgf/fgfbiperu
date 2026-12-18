import type { OpcionGrafico } from './echartsMotor'
import { formatearFecha, formatearNumero, formatearPorcentaje } from './formato'
import { COLORES_GRAFICO, FUENTE_GRAFICO } from './tema'

export interface BarraDato {
  etiqueta: string
  valor: number
  /** Líneas informativas secundarias para el tooltip (p. ej. "398 jabas · 21,0 kg/jaba"). */
  lineasTooltip?: readonly string[]
  /** Si esta barra permite profundizar (drill-down) al hacer clic. */
  clicable?: boolean
}

export interface PuntoSerieTemporal {
  /** Fecha ISO "AAAA-MM-DD". */
  fecha: string
  /** Valor principal del día/período (se dibuja como barra). */
  valor: number
  /** Serie secundaria opcional, p. ej. promedio móvil de 7 días (se dibuja como línea). */
  linea?: number | null
}

function escaparHtml(texto: string): string {
  return texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

/** Calcula el alto recomendado del lienzo para barras horizontales según la cantidad de filas. */
export function altoGraficoBarras(cantidadFilas: number): number {
  const ALTO_FILA = 38
  const ALTO_MARGENES = 36
  return Math.max(cantidadFilas * ALTO_FILA + ALTO_MARGENES, 140)
}

/** Arma la configuración de ECharts para barras horizontales ejecutivas. */
export function armarOpcionBarras(
  datos: readonly BarraDato[],
  opciones: {
    unidad: string
    total?: number
    anchoEtiquetas?: number
    textoAccionClick?: string
  },
): OpcionGrafico {
  const { unidad, total, anchoEtiquetas = 115, textoAccionClick } = opciones
  const conUnidad = (valor: number) => `${formatearNumero(valor)} ${unidad}`

  return {
    animationDuration: 280,
    textStyle: {
      fontFamily: FUENTE_GRAFICO,
      color: COLORES_GRAFICO.texto,
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: COLORES_GRAFICO.fondo,
      borderColor: COLORES_GRAFICO.borde,
      borderWidth: 1,
      textStyle: { color: COLORES_GRAFICO.texto, fontSize: 13 },
      formatter: (params: unknown) => {
        const lista = Array.isArray(params) ? params : [params]
        const primero = lista[0] as { dataIndex?: number } | undefined
        const indice = primero?.dataIndex ?? -1
        const fila = datos[indice]
        if (!fila) return ''

        const partes = [
          `<div style="font-weight:600;margin-bottom:4px">${escaparHtml(fila.etiqueta)}</div>`,
          `<div><strong>${escaparHtml(conUnidad(fila.valor))}</strong></div>`,
        ]
        if (fila.lineasTooltip?.length) {
          for (const linea of fila.lineasTooltip) {
            partes.push(
              `<div style="color:${COLORES_GRAFICO.textoTenue};font-size:12px">${escaparHtml(linea)}</div>`,
            )
          }
        }
        if (total && total > 0) {
          const proporcion = fila.valor / total
          partes.push(
            `<div style="color:${COLORES_GRAFICO.textoTenue};font-size:12px">${escaparHtml(formatearPorcentaje(proporcion))} del total</div>`,
          )
        }
        if (fila.clicable && textoAccionClick) {
          partes.push(
            `<div style="color:${COLORES_GRAFICO.primario};font-size:12px;margin-top:4px;font-weight:500">${escaparHtml(textoAccionClick)}</div>`,
          )
        }
        return partes.join('')
      },
    },
    grid: {
      top: 8,
      bottom: 24,
      left: anchoEtiquetas,
      right: 96,
      containLabel: false,
    },
    xAxis: {
      type: 'value',
      axisLabel: {
        color: COLORES_GRAFICO.textoTenue,
        fontSize: 11,
        formatter: (valor: number) => formatearNumero(valor),
      },
      splitLine: {
        lineStyle: { color: COLORES_GRAFICO.grilla },
      },
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: datos.map((d) => d.etiqueta),
      axisLine: { lineStyle: { color: COLORES_GRAFICO.borde } },
      axisTick: { show: false },
      axisLabel: {
        color: COLORES_GRAFICO.texto,
        fontSize: 12,
        width: Math.max(anchoEtiquetas - 14, 60),
        overflow: 'truncate',
      },
    },
    series: [
      {
        type: 'bar',
        barMaxWidth: 26,
        data: datos.map((d) => ({
          value: d.valor,
          cursor: d.clicable ? 'pointer' : 'default',
          itemStyle: {
            color: d.clicable === false ? COLORES_GRAFICO.inactivo : COLORES_GRAFICO.primario,
            borderRadius: [0, 4, 4, 0],
          },
          emphasis: {
            itemStyle: {
              color: COLORES_GRAFICO.primarioHover,
            },
          },
        })),
        label: {
          show: true,
          position: 'right',
          color: COLORES_GRAFICO.texto,
          fontSize: 12,
          formatter: (p) => {
            const valor = typeof p.value === 'number' ? p.value : Number(p.value ?? 0)
            return conUnidad(valor)
          },
        },
      },
    ],
  }
}

/**
 * Arma la configuración de ECharts para series temporales largas (p. ej. campaña completa
 * febrero–diciembre), combinando barras diarias + línea opcional (media móvil) + `dataZoom`.
 */
export function armarOpcionSerieTemporal(
  puntos: readonly PuntoSerieTemporal[],
  opciones: {
    unidad: string
    nombreBarras: string
    nombreLinea?: string
    conZoom?: boolean
  },
): OpcionGrafico {
  const { unidad, nombreBarras, nombreLinea, conZoom = puntos.length > 14 } = opciones
  const tieneLinea = Boolean(nombreLinea && puntos.some((p) => p.linea != null))
  const conUnidad = (valor: number) => `${formatearNumero(valor)} ${unidad}`

  return {
    animationDuration: 280,
    textStyle: {
      fontFamily: FUENTE_GRAFICO,
      color: COLORES_GRAFICO.texto,
    },
    legend: tieneLinea
      ? {
          top: 0,
          data: [nombreBarras, nombreLinea!],
          textStyle: { color: COLORES_GRAFICO.texto, fontSize: 12 },
        }
      : undefined,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' },
      backgroundColor: COLORES_GRAFICO.fondo,
      borderColor: COLORES_GRAFICO.borde,
      borderWidth: 1,
      textStyle: { color: COLORES_GRAFICO.texto, fontSize: 13 },
      formatter: (params: unknown) => {
        const lista = Array.isArray(params) ? params : [params]
        const primero = lista[0] as { dataIndex?: number } | undefined
        const punto = puntos[primero?.dataIndex ?? -1]
        if (!punto) return ''

        const filas = [
          `<div style="font-weight:600;margin-bottom:4px">${escaparHtml(formatearFecha(punto.fecha))}</div>`,
          `<div>${escaparHtml(nombreBarras)}: <strong>${escaparHtml(conUnidad(punto.valor))}</strong></div>`,
        ]
        if (tieneLinea && punto.linea != null) {
          filas.push(
            `<div>${escaparHtml(nombreLinea!)}: <strong>${escaparHtml(conUnidad(punto.linea))}</strong></div>`,
          )
        }
        return filas.join('')
      },
    },
    grid: {
      top: tieneLinea ? 36 : 16,
      left: 56,
      right: 16,
      bottom: conZoom ? 64 : 28,
    },
    xAxis: {
      type: 'category',
      data: puntos.map((p) => p.fecha),
      axisLine: { lineStyle: { color: COLORES_GRAFICO.borde } },
      axisLabel: {
        color: COLORES_GRAFICO.textoTenue,
        fontSize: 11,
        formatter: (iso: string) => formatearFecha(iso),
      },
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        color: COLORES_GRAFICO.textoTenue,
        fontSize: 11,
        formatter: (valor: number) => formatearNumero(valor),
      },
      splitLine: { lineStyle: { color: COLORES_GRAFICO.grilla } },
    },
    dataZoom: conZoom
      ? [
          { type: 'inside', start: 0, end: 100 },
          {
            type: 'slider',
            height: 22,
            bottom: 8,
            borderColor: COLORES_GRAFICO.borde,
            fillerColor: 'rgba(47, 107, 58, 0.14)',
            handleStyle: { color: COLORES_GRAFICO.primario },
            labelFormatter: (_valor, textoFecha) => formatearFecha(String(textoFecha)),
          },
        ]
      : undefined,
    series: [
      {
        name: nombreBarras,
        type: 'bar',
        barMaxWidth: 22,
        itemStyle: {
          color: COLORES_GRAFICO.primario,
          borderRadius: [3, 3, 0, 0],
        },
        data: puntos.map((p) => p.valor),
      },
      ...(tieneLinea
        ? [
            {
              name: nombreLinea!,
              type: 'line' as const,
              smooth: true,
              showSymbol: puntos.length <= 31,
              symbolSize: 5,
              lineStyle: { width: 2.5, color: COLORES_GRAFICO.acento },
              itemStyle: { color: COLORES_GRAFICO.acento },
              data: puntos.map((p) => p.linea ?? null),
            },
          ]
        : []),
    ],
  }
}
