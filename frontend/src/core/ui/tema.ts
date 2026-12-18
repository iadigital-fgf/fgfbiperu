import { createTheme, type MantineColorsTuple } from '@mantine/core'

/**
 * Tema de Mantine: ÚNICA fuente de la identidad visual (colores, radios, tipografía).
 * Los componentes usan las props de Mantine (c="dimmed", bg="gray.0", ...) o sus
 * variables CSS (--mantine-color-*), y los gráficos en Canvas leen `COLORES_GRAFICO`
 * y `FUENTE_GRAFICO` desde acá para mantener exactamente la misma identidad.
 */

// Verde institucional (#2f6b3a) en la posición 7, con sus tonos más claros y oscuros.
const verde: MantineColorsTuple = [
  '#ecf5ed',
  '#dbeadd',
  '#b5d4b9',
  '#8dbd93',
  '#6ba973',
  '#559c5e',
  '#3f8a49',
  '#2f6b3a',
  '#255830',
  '#1a4223',
]

export const FUENTE_GRAFICO = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"

export const COLORES_GRAFICO = {
  primario: verde[7],
  primarioHover: verde[5],
  primarioSuave: verde[1],
  inactivo: '#5f7d65',
  acento: '#c97a2b',
  texto: '#212529',
  textoTenue: '#6c757d',
  grilla: '#e9ecef',
  borde: '#dee2e6',
  fondo: '#ffffff',
} as const

export const tema = createTheme({
  primaryColor: 'verde',
  primaryShade: 7,
  colors: { verde },
  defaultRadius: 'md',
  fontFamily: FUENTE_GRAFICO,
  headings: { fontWeight: '600' },
})
