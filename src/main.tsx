import { StrictMode, Component, type ErrorInfo, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('X Notes', error, info)
  }
  render() {
    return this.state.failed ? (
      <main className="fatal">
        <h1>No se pudo abrir X Notes</h1>
        <p>Tus documentos guardados permanecen en este navegador. Recarga para intentarlo de nuevo.</p>
        <button onClick={() => location.reload()}>Volver a abrir</button>
      </main>
    ) : (
      this.props.children
    )
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
