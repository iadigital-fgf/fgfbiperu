import { ActionIcon, Button, Group, Table, Text } from '@mantine/core'
import { useState, type ReactNode } from 'react'
import { formatearNumero, formatearPorcentaje } from './formato'

/** Un nivel de la jerarquía (p. ej. etapa → módulo → lote). `valor` es su subtotal. */
export interface NodoJerarquia {
  /** Único en todo el árbol. */
  clave: string
  nombre: string
  valor: number
  hijos?: NodoJerarquia[]
}

const SANGRIA_PX = 24
const ESTILO_NUMERO = { fontVariantNumeric: 'tabular-nums' } as const

/**
 * Una sola tabla para toda la jerarquía: cada fila con hijos es un subtotal que se
 * abre o se cierra. Arranca todo abierto. Lo pueden usar todos los sistemas.
 */
export function TablaJerarquica({
  nodos,
  total,
  unidad,
  etiquetaValor,
}: {
  nodos: NodoJerarquia[]
  /** Total del que cada fila es una parte (para el %). */
  total: number
  /** Unidad de los valores, p. ej. "kg". */
  unidad: string
  /** Encabezado de la columna de valores, p. ej. "Kilos". */
  etiquetaValor: string
}) {
  const [cerrados, setCerrados] = useState<ReadonlySet<string>>(new Set())

  const conUnidad = (valor: number) => `${formatearNumero(valor)} ${unidad}`
  const parte = (valor: number) => (total > 0 ? formatearPorcentaje(valor / total) : '—')
  const conHijos = clavesConHijos(nodos)

  const alternar = (clave: string) =>
    setCerrados((actuales) => {
      const nuevos = new Set(actuales)
      if (nuevos.has(clave)) nuevos.delete(clave)
      else nuevos.add(clave)
      return nuevos
    })

  const filas: ReactNode[] = []
  const agregar = (nodo: NodoJerarquia, nivel: number) => {
    const tieneHijos = (nodo.hijos?.length ?? 0) > 0
    const abierto = !cerrados.has(nodo.clave)
    filas.push(
      <Table.Tr key={nodo.clave}>
        <Table.Td>
          <Group gap={4} wrap="nowrap" pl={nivel * SANGRIA_PX}>
            {tieneHijos ? (
              <ActionIcon
                variant="subtle"
                color="gray"
                size="sm"
                onClick={() => alternar(nodo.clave)}
                aria-expanded={abierto}
                aria-label={`${abierto ? 'Contraer' : 'Expandir'} ${nodo.nombre}`}
              >
                {abierto ? '▾' : '▸'}
              </ActionIcon>
            ) : (
              // Mismo ancho que el botón, para que los nombres queden alineados.
              <span style={{ width: 22, flex: 'none' }} aria-hidden />
            )}
            <Text span fw={tieneHijos ? (nivel === 0 ? 600 : 500) : undefined}>
              {nodo.nombre}
            </Text>
          </Group>
        </Table.Td>
        <Table.Td ta="right" fw={tieneHijos ? 500 : undefined} style={ESTILO_NUMERO}>
          {conUnidad(nodo.valor)}
        </Table.Td>
        <Table.Td ta="right" c="dimmed" style={ESTILO_NUMERO}>
          {parte(nodo.valor)}
        </Table.Td>
      </Table.Tr>,
    )
    if (tieneHijos && abierto) for (const hijo of nodo.hijos!) agregar(hijo, nivel + 1)
  }
  for (const nodo of nodos) agregar(nodo, 0)

  return (
    <>
      {conHijos.length > 0 && (
        <Group gap="xs" mb="xs">
          <Button variant="subtle" size="xs" onClick={() => setCerrados(new Set())}>
            Expandir todo
          </Button>
          <Button variant="subtle" size="xs" onClick={() => setCerrados(new Set(conHijos))}>
            Contraer todo
          </Button>
        </Group>
      )}
      <Table.ScrollContainer minWidth={320}>
        <Table highlightOnHover verticalSpacing="xs">
          <Table.Thead>
            <Table.Tr>
              <Table.Th />
              <Table.Th ta="right">{etiquetaValor}</Table.Th>
              <Table.Th ta="right">%</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>{filas}</Table.Tbody>
          <Table.Tfoot>
            <Table.Tr>
              <Table.Th>Total</Table.Th>
              <Table.Th ta="right" style={ESTILO_NUMERO}>
                {conUnidad(total)}
              </Table.Th>
              <Table.Th ta="right" c="dimmed" style={ESTILO_NUMERO}>
                {parte(total)}
              </Table.Th>
            </Table.Tr>
          </Table.Tfoot>
        </Table>
      </Table.ScrollContainer>
    </>
  )
}

function clavesConHijos(nodos: NodoJerarquia[]): string[] {
  return nodos.flatMap((n) => (n.hijos?.length ? [n.clave, ...clavesConHijos(n.hijos)] : []))
}
