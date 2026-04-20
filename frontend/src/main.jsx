import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import 'bootstrap/dist/css/bootstrap.min.css'
import App from './App'
import './index.css'

// Configuración del cliente de React Query con opciones predeterminadas para reintentos y tiempo de caché, que se aplicarán a todas las consultas realizadas a través de este cliente
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } }
})

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
        {/* Configuración del Toaster para mostrar notificaciones de éxito y error con estilos personalizados que se integran con el tema de Bootstrap */}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: 'var(--bs-body-bg)',
              color: 'var(--bs-body-color)',
              border: '1px solid var(--bs-border-color)',
              borderRadius: 'var(--bs-border-radius)',
            }
          }}
        />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
)
