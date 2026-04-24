import React from 'react';
import './ChessBoard.css';

const ChessBoard = () => {
  // Definimos las coordenadas del tablero estándar
  const columnas = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const filas = ['8', '7', '6', '5', '4', '3', '2', '1'];

  // Función inteligente para colocar las piezas iniciales sin escribir 32 variables
  const obtenerPiezaInicial = (columna, fila) => {
    const color = fila === '1' || fila === '2' ? 'white' : (fila === '7' || fila === '8' ? 'black' : null);
    if (!color) return null; // Casillas vacías en el centro

    let tipo = 'pawn';
    if (fila === '1' || fila === '8') {
      if (columna === 'a' || columna === 'h') tipo = 'rook';
      if (columna === 'b' || columna === 'g') tipo = 'knight';
      if (columna === 'c' || columna === 'f') tipo = 'bishop';
      if (columna === 'd') tipo = 'queen';
      if (columna === 'e') tipo = 'king';
    }

    return {
      src: `/pieces/${color}-${tipo}.png`,
      alt: `${tipo} ${color}`
    };
  };

  return (
    <section className="contenido-1 jugar">
      <h2>Juega una partida</h2>
      <p>Juega una partida de ajedrez en solitario o contra el bot.</p>
      
      <div className="partida-layout">
        <div className="partida-tablero-col">
          <div className="tablero">
            {/* se recorren las filas (de la 8 a la 1) */}
            {filas.map((fila, rowIndex) => (
              <div key={fila} className="fila">
                
                {/* Por cada fila, se recorren las columnas (de la 'a' a la 'h') */}
                {columnas.map((columna, colIndex) => {
                  const esCasillaClara = (rowIndex + colIndex) % 2 === 0;
                  const claseCasilla = esCasillaClara ? 'casilla-blanca' : 'casilla-negra';
                  const claseTexto = esCasillaClara ? 'casilla-nombre-blanca' : 'casilla-nombre-negra';
                  const nombreCasilla = `${columna}${fila}`;
                  const pieza = obtenerPiezaInicial(columna, fila);

                  return (
                    <div key={nombreCasilla} className={claseCasilla}>
                      {/* Si hay una pieza para esta casilla, la dibujamos */}
                      {pieza && (
                        <img className="pieza" src={pieza.src} alt={pieza.alt} />
                      )}
                      <span className={claseTexto}>{nombreCasilla}</span>
                    </div>
                  );
                })}

              </div>
            ))}
          </div>
        </div>

        <aside className="panel-partida" aria-label="Registro de la partida">
          <h3 className="panel-partida-titulo">Movimientos</h3>
          <div className="movimientos-scroll">
            <table className="tabla-movimientos">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Blancas</th>
                  <th scope="col">Negras</th>
                </tr>
              </thead>
              <tbody id="lista-movimientos">
                {/* Aquí será inyectado el historial después */}
              </tbody>
            </table>
          </div>
          <button type="button" className="boton-principal boton-panel">
            Exportar PGN
          </button>
        </aside>
      </div>

      <div className="controles">
        <button type="button" className="boton-principal">Nueva partida</button>
        <button type="button" className="boton-principal">Reiniciar partida</button>
        <button type="button" className="boton-principal">Deshacer movimiento</button>
        <button type="button" className="boton-principal">Rehacer movimiento</button>
      </div>
    </section>
  );
};

export default ChessBoard;