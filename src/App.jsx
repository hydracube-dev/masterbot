import React from 'react';
import ChessBoard from './components/ChessBoard';

function App() {
  return (
    <div className="app-container">
      <header>
        <div className="logo">
          <img src="assets/logo.png" alt="Logo" />
          <span className="logo">Masterbot</span>
        </div>
        <nav className="menu">
          <a href="#">Inicio</a>
          <a href="#" className="menu-primary">Juega una partida</a>
          <a href="#">Analizar partida</a>
          <a href="#">Historial de partidas</a>
        </nav>
      </header>

      <section className="encabezado-1">
        <h1>Masterbot</h1>
        <p>Masterbot es un bot de ajedrez que usa el motor de ajedrez Stockfish.</p>
      </section>

      {/* --- EL CAMBIO ESTÁ AQUÍ --- */}
      <div className="partida-layout">
        <ChessBoard />
      </div>
      {/* --------------------------- */}

      <section className="eula">
        <h2>EULA</h2>
        <p>Para ver el EULA haz click <a href="eula.html"><b>aquí</b></a>.</p>
      </section>
    </div>
  );
}

export default App;