import { createTheme, type MantineColorsTuple } from '@mantine/core'

/**
 * Tema de Mantine: ÚNICA fuente de la identidad visual (colores, radios, tipografía).
 * Los componentes usan las props de Mantine (c="dimmed", bg="gray.0", ...) o sus
 * variables CSS (--mantine-color-*), nunca colores sueltos.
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

export const tema = createTheme({
  primaryColor: 'verde',
  primaryShade: 7,
  colors: { verde },
  defaultRadius: 'md',
  fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  headings: { fontWeight: '600' },
})
