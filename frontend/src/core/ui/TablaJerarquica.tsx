import {
  ActionIcon,
  Box,
  Button,
  Group,
  Progress,
  Table,
  Text,
  UnstyledButton,
} from '@mantine/core'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
} from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { formatearNumero, formatearPorcentaje } from './formato'
import {
  alternarOrdenTabla,
  clavesConHijos,
  ordenarNodosJerarquia,
  type ColumnaOrden,
  type DefinicionColumnaExtra,
  type NodoJerarquia,
  type OrdenTabla,
} from './tablaJerarquicaOrden'

export type { DefinicionColumnaExtra, NodoJerarquia } from './tablaJerarquicaOrden'

const SANGRIA_PX = 22
const ESTILO_NUMERO = { fontVariantNumeric: 'tabular-nums' } as const

/**
 * Una sola tabla para toda la jerarquía: cada fila con hijos es un subtotal que se
 * abre o se cierra, soporta columnas numéricas adicionales (p. ej. Jabas y kg/jaba),
 * permite ordenar por columnas respetando los niveles y muestra `%` con barra inline.
 */
export function TablaJerarquica({
  nodos,
  total,
  unidad,
  etiquetaValor,
  etiquetaNombre = 'Nivel',
  columnasExtra = [],
}: {
  nodos: readonly NodoJerarquia[]
  /** Total del que cada fila es una parte (para el %). */
  total: number
  /** Unidad de los valores principales, p. ej. "kg". */
  unidad: string
  /** Encabezado de la columna de valores principales, p. ej. "Kilos". */
  etiquetaValor: string
  /** Encabezado de la primera columna, p. ej. "Nivel" o "Ubicación". */
  etiquetaNombre?: string
  /** Columnas numéricas auxiliares opcionales (antes o después de la columna principal). */
  columnasExtra?: readonly DefinicionColumnaExtra[]
}) {
  const [cerrados, setCerrados] = useState<ReadonlySet<string>>(new Set())
  const [orden, setOrden] = useState<OrdenTabla | null>(null)

  const nodosOrdenados = useMemo(() => ordenarNodosJerarquia(nodos, orden), [nodos, orden])
  const conHijos = useMemo(() => clavesConHijos(nodos), [nodos])

  const columnasAntes = useMemo(
    () => columnasExtra.filter((c) => (c.posicion ?? 'antes') === 'antes'),
    [columnasExtra],
  )
  const columnasDespues = useMemo(
    () => columnasExtra.filter((c) => c.posicion === 'despues'),
    [columnasExtra],
  )

  const conUnidad = (valor: number) => `${formatearNumero(valor)} ${unidad}`
  const parteTexto = (valor: number) => (total > 0 ? formatearPorcentaje(valor / total) : '—')
  const porcentajeBarra = (valor: number) =>
    total > 0 ? Math.min(100, Math.max(0, (valor / total) * 100)) : 0

  const alternarFila = (clave: string) =>
    setCerrados((actuales) => {
      const nuevos = new Set(actuales)
      if (nuevos.has(clave)) nuevos.delete(clave)
      else nuevos.add(clave)
      return nuevos
    })

  const cambiarOrden = (columna: ColumnaOrden) =>
    setOrden((actual) => alternarOrdenTabla(actual, columna))

  const filas: ReactNode[] = []
  const agregar = (nodo: NodoJerarquia, nivel: number) => {
    const tieneHijos = (nodo.hijos?.length ?? 0) > 0
    const abierto = !cerrados.has(nodo.clave)
    const pct = porcentajeBarra(nodo.valor)
    const colorBarra = nivel === 0 ? 'verde.7' : nivel === 1 ? 'verde.5' : 'verde.4'
    const pesoTexto = tieneHijos ? (nivel === 0 ? 600 : 500) : undefined

    filas.push(
      <Table.Tr key={nodo.clave} bg={nivel === 0 && tieneHijos ? 'gray.0' : undefined}>
        <Table.Td>
          <Group gap={6} wrap="nowrap" pl={nivel * SANGRIA_PX}>
            {tieneHijos ? (
              <ActionIcon
                variant="subtle"
                color="gray"
                size="sm"
                onClick={() => alternarFila(nodo.clave)}
                aria-expanded={abierto}
                aria-label={`${abierto ? 'Contraer' : 'Expandir'} ${nodo.nombre}`}
              >
                {abierto ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              </ActionIcon>
            ) : (
              // Mismo ancho que el botón, para que los nombres queden alineados.
              <Box component="span" w={22} style={{ flex: 'none' }} aria-hidden />
            )}
            <Text span size="sm" fw={pesoTexto} c={nodo.esVacio ? 'dimmed' : undefined}>
              {nodo.nombre}
            </Text>
          </Group>
        </Table.Td>

        {columnasAntes.map((col) => (
          <Table.Td key={col.id} ta="right" style={ESTILO_NUMERO}>
            <Text span size="sm" fw={pesoTexto}>
              {col.formatear(nodo)}
            </Text>
          </Table.Td>
        ))}

        <Table.Td ta="right" style={ESTILO_NUMERO}>
          <Text span size="sm" fw={pesoTexto}>
            {conUnidad(nodo.valor)}
          </Text>
        </Table.Td>

        {columnasDespues.map((col) => (
          <Table.Td key={col.id} ta="right" c="dimmed" style={ESTILO_NUMERO}>
            <Text span size="sm">
              {col.formatear(nodo)}
            </Text>
          </Table.Td>
        ))}

        <Table.Td miw={150} w={200}>
          <Group gap="xs" wrap="nowrap" justify="flex-end">
            <Box visibleFrom="xs" style={{ flex: 1 }} miw={56}>
              <Progress
                value={pct}
                color={colorBarra}
                size={nivel === 0 ? 'sm' : 'xs'}
                radius="xl"
                aria-hidden
              />
            </Box>
            <Text span size="sm" c="dimmed" ta="right" miw={52} style={ESTILO_NUMERO}>
              {parteTexto(nodo.valor)}
            </Text>
          </Group>
        </Table.Td>
      </Table.Tr>,
    )
    if (tieneHijos && abierto) {
      for (const hijo of nodo.hijos!) agregar(hijo, nivel + 1)
    }
  }
  for (const nodo of nodosOrdenados) agregar(nodo, 0)

  const todoCerrado = conHijos.length > 0 && cerrados.size >= conHijos.length

  return (
    <>
      <Group justify="space-between" gap="xs" mb="xs" wrap="wrap">
        {conHijos.length > 0 ? (
          <Group gap={6}>
            <Button
              variant="subtle"
              size="compact-xs"
              leftSection={<ChevronsUpDown size={14} />}
              disabled={cerrados.size === 0}
              onClick={() => setCerrados(new Set())}
            >
              Expandir todo
            </Button>
            <Button
              variant="subtle"
              size="compact-xs"
              leftSection={<ChevronsDownUp size={14} />}
              disabled={todoCerrado}
              onClick={() => setCerrados(new Set(conHijos))}
            >
              Contraer todo
            </Button>
          </Group>
        ) : (
          <span />
        )}
        {orden && (
          <Button variant="subtle" color="gray" size="compact-xs" onClick={() => setOrden(null)}>
            Restablecer orden
          </Button>
        )}
      </Group>

      <Table.ScrollContainer minWidth={columnasExtra.length > 0 ? 520 : 340}>
        <Table highlightOnHover verticalSpacing="xs">
          <Table.Thead>
            <Table.Tr>
              <EncabezadoOrdenable
                etiqueta={etiquetaNombre}
                columna="nombre"
                orden={orden}
                alOrdenar={cambiarOrden}
              />
              {columnasAntes.map((col) =>
                col.ordenable ? (
                  <EncabezadoOrdenable
                    key={col.id}
                    etiqueta={col.etiqueta}
                    columna={`extra:${col.id}`}
                    orden={orden}
                    alinearDerecha
                    alOrdenar={cambiarOrden}
                  />
                ) : (
                  <Table.Th key={col.id} ta="right">
                    {col.etiqueta}
                  </Table.Th>
                ),
              )}
              <EncabezadoOrdenable
                etiqueta={etiquetaValor}
                columna="valor"
                orden={orden}
                alinearDerecha
                alOrdenar={cambiarOrden}
              />
              {columnasDespues.map((col) =>
                col.ordenable ? (
                  <EncabezadoOrdenable
                    key={col.id}
                    etiqueta={col.etiqueta}
                    columna={`extra:${col.id}`}
                    orden={orden}
                    alinearDerecha
                    alOrdenar={cambiarOrden}
                  />
                ) : (
                  <Table.Th key={col.id} ta="right">
                    {col.etiqueta}
                  </Table.Th>
                ),
              )}
              <EncabezadoOrdenable
                etiqueta="Participación"
                columna="valor"
                orden={orden}
                alinearDerecha
                alOrdenar={cambiarOrden}
              />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>{filas}</Table.Tbody>
          <Table.Tfoot>
            <Table.Tr>
              <Table.Th>Total</Table.Th>
              {columnasAntes.map((col) => (
                <Table.Th key={col.id} ta="right" style={ESTILO_NUMERO}>
                  {col.pie}
                </Table.Th>
              ))}
              <Table.Th ta="right" style={ESTILO_NUMERO}>
                {conUnidad(total)}
              </Table.Th>
              {columnasDespues.map((col) => (
                <Table.Th key={col.id} ta="right" c="dimmed" style={ESTILO_NUMERO}>
                  {col.pie}
                </Table.Th>
              ))}
              <Table.Th ta="right" c="dimmed" style={ESTILO_NUMERO}>
                {parteTexto(total)}
              </Table.Th>
            </Table.Tr>
          </Table.Tfoot>
        </Table>
      </Table.ScrollContainer>
    </>
  )
}

function EncabezadoOrdenable({
  etiqueta,
  columna,
  orden,
  alinearDerecha = false,
  alOrdenar,
}: {
  etiqueta: string
  columna: ColumnaOrden
  orden: OrdenTabla | null
  alinearDerecha?: boolean
  alOrdenar: (columna: ColumnaOrden) => void
}) {
  const activo = orden?.columna === columna
  const ariaSort = activo
    ? orden.direccion === 'asc'
      ? 'ascending'
      : 'descending'
    : 'none'

  const Icono = !activo ? ArrowUpDown : orden.direccion === 'asc' ? ArrowUp : ArrowDown

  return (
    <Table.Th ta={alinearDerecha ? 'right' : 'left'} aria-sort={ariaSort}>
      <UnstyledButton
        type="button"
        onClick={() => alOrdenar(columna)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          fontWeight: 600,
          fontSize: 'var(--mantine-font-size-sm)',
          color: activo ? 'var(--mantine-color-verde-8)' : 'inherit',
        }}
      >
        <span>{etiqueta}</span>
        <Icono size={13} style={{ opacity: activo ? 1 : 0.45 }} aria-hidden />
      </UnstyledButton>
    </Table.Th>
  )
}
