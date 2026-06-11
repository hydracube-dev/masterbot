import React, { useEffect } from 'react';
import ChessBoard from './components/ChessBoard';

function App() {
  useEffect(() => {
    const revealItems = document.querySelectorAll<HTMLElement>('[data-scroll-reveal]');

    if (!('IntersectionObserver' in window)) {
      revealItems.forEach((item) => item.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.16,
        rootMargin: '0px 0px -8% 0px'
      }
    );

    revealItems.forEach((item) => observer.observe(item));

    return () => observer.disconnect();
  }, []);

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

      <section className="encabezado-1" data-scroll-reveal="rise">
        <h1>Masterbot</h1>
        <p>Masterbot es un bot de ajedrez que usa el motor de ajedrez Stockfish.</p>
      </section>

      <ChessBoard />

      <section className="eula" data-scroll-reveal="rise">
        <h2>EULA</h2>
        <p>Para ver el EULA haz click <a href="../static/eula.html"><b>aquí</b></a>.</p>
      </section>
    </div>
  );
}

export default App;
