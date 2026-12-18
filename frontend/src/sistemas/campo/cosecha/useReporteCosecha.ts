import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '@/core/api/cliente'
import { pedirKilos, pedirPeriodo } from './api'
import type { Pedido } from './pedido'
import type { FiltrosKilos, Periodo, ReporteKilos } from './tipos'
import { CLAVE_COSECHA } from './useFiltrosCosecha'

export interface Resultado {
  /** Período calculado por el backend (null en "personalizado": el rango lo eligió el usuario). */
  periodo: Periodo | null
  reporte: ReporteKilos
}

export type EstadoReporte =
  | { estado: 'incompleto' }
  | { estado: 'cargando'; demorado: boolean }
  | { estado: 'error'; mensaje: string; status: number | null }
  | ({ estado: 'listo' } & Resultado)

/** A partir de cuánto se avisa que la consulta está tardando (la primera a Fabric, 1–13 s). */
const AVISO_DEMORA_MS = 1500

/**
 * Pide y cachea en el navegador los kilos del período (con filtros opcionales).
 *
 * - Para los tipos fijos primero resuelve el rango contra `/periodo` (también cacheado por
 *   separado, así cambiar solo etapa/módulo/lote reutiliza el rango sin otra ida al servidor).
 * - `keepPreviousData` conserva en pantalla el último resultado válido mientras carga un
 *   nuevo filtro o período, y volver a una consulta reciente responde en 0 ms.
 * - `actualizar()` invalida la caché de Cosecha en el navegador y vuelve a pedir al backend.
 */
export function useReporteCosecha(pedido: Pedido, filtros: FiltrosKilos) {
  const queryClient = useQueryClient()

  const { tipo } = pedido
  const fecha = pedido.tipo === 'personalizado' ? undefined : pedido.fecha
  const desde = pedido.tipo === 'personalizado' ? pedido.desde : undefined
  const hasta = pedido.tipo === 'personalizado' ? pedido.hasta : undefined
  const incompleto = tipo === 'personalizado' && (!desde || !hasta)
  const { etapa, modulo, lote } = filtros

  const claveParametros = {
    tipo,
    fecha: fecha ?? null,
    desde: desde ?? null,
    hasta: hasta ?? null,
    etapa,
    modulo,
    lote,
  }
  const claveSerializada = JSON.stringify(claveParametros)

  const consulta = useQuery({
    queryKey: [...CLAVE_COSECHA, 'reporte', claveParametros],
    enabled: !incompleto,
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }): Promise<Resultado> => {
      const filtrosKilos = { etapa, modulo, lote }
      if (tipo === 'personalizado') {
        const reporte = await pedirKilos(desde!, hasta!, filtrosKilos, signal)
        return { periodo: null, reporte }
      }
      const periodo = await queryClient.fetchQuery({
        queryKey: [...CLAVE_COSECHA, 'periodo', { tipo, fecha: fecha ?? null }],
        queryFn: ({ signal: s }) => pedirPeriodo(tipo, fecha, s),
      })
      const reporte = await pedirKilos(periodo.desde, periodo.hasta, filtrosKilos, signal)
      return { periodo, reporte }
    },
  })

  const [claveDemorada, setClaveDemorada] = useState<string | null>(null)

  useEffect(() => {
    if (!consulta.isFetching) return
    const temporizador = setTimeout(() => setClaveDemorada(claveSerializada), AVISO_DEMORA_MS)
    return () => {
      clearTimeout(temporizador)
      setClaveDemorada(null)
    }
  }, [consulta.isFetching, claveSerializada])

  const demorado = consulta.isFetching && claveDemorada === claveSerializada

  const actualizar = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: CLAVE_COSECHA })
  }, [queryClient])

  const hoy =
    consulta.data?.periodo?.hoy ??
    queryClient
      .getQueriesData<Periodo>({ queryKey: [...CLAVE_COSECHA, 'periodo'] })
      .find(([, p]) => p?.hoy)?.[1]?.hoy ??
    null

  let estado: EstadoReporte
  let anterior: Resultado | null = null

  if (incompleto) {
    estado = { estado: 'incompleto' }
  } else if (consulta.isError) {
    if (consulta.error instanceof ApiError && consulta.error.status === 401) {
      estado = { estado: 'cargando', demorado: false }
    } else {
      estado =
        consulta.error instanceof ApiError
          ? { estado: 'error', mensaje: consulta.error.message, status: consulta.error.status }
          : {
              estado: 'error',
              mensaje: 'No se pudo conectar con el servidor.',
              status: null,
            }
    }
  } else if (consulta.isPending || consulta.isPlaceholderData) {
    anterior = consulta.data ?? null
    estado = { estado: 'cargando', demorado }
  } else {
    anterior = consulta.data
    estado = { estado: 'listo', ...consulta.data }
  }

  return {
    ...estado,
    anterior,
    hoy,
    actualizando: !incompleto && consulta.isFetching,
    demorado,
    reintentar: actualizar,
    actualizar,
  }
}
