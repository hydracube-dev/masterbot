import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// Se eliminó la función App() que estaba aquí para que 
// React use la que viene del archivo App.tsx importado arriba.

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('No se encontrÃ³ el elemento root');
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
