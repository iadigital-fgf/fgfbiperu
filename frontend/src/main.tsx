import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Estilos de Mantine (incluye su base global). Van antes que los CSS Modules propios
// para que estos puedan ajustar a los de Mantine.
import '@mantine/core/styles.css'
import '@mantine/dates/styles.css'
import '@mantine/charts/styles.css'
import { App } from '@/app/App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
