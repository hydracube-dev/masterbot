import React, {
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  useEffect,
  useMemo,
  useState
} from 'react';
import './ChessBoard.css';
import {
  applyMove,
  cloneGameState,
  createInitialGameState,
  colorOf,
  getLegalMoves,
  isCheckmate,
  isStalemate,
  toSquare
} from './chessLogic';
import type { GameState, Move, PieceCode, Square } from './chessLogic';
import { buildPgnDocument, moveToSan } from './pgn';

const PIECE_SRC: Record<PieceCode, string> = {
  wP: 'pieces/white-pawn.png',
  wR: 'pieces/white-rook.png',
  wN: 'pieces/white-knight.png',
  wB: 'pieces/white-bishop.png',
  wQ: 'pieces/white-queen.png',
  wK: 'pieces/white-king.png',
  bP: 'pieces/black-pawn.png',
  bR: 'pieces/black-rook.png',
  bN: 'pieces/black-knight.png',
  bB: 'pieces/black-bishop.png',
  bQ: 'pieces/black-queen.png',
  bK: 'pieces/black-king.png'
};

const columnLabels = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const rowLabels = ['8', '7', '6', '5', '4', '3', '2', '1'];

const ChessBoard = () => {
  const initialState = useMemo<GameState>(() => createInitialGameState(), []);
  const [game, setGame] = useState<GameState>(initialState);
  const [history, setHistory] = useState<GameState[]>([cloneGameState(initialState)]);
  const [moves, setMoves] = useState<Move[]>([]);
  const [cursor, setCursor] = useState(0);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [legalMoves, setLegalMoves] = useState<Move[]>([]);
  const [promotionMoves, setPromotionMoves] = useState<Move[]>([]);
  const [showPromotionModal, setShowPromotionModal] = useState(false);

  const displayedMoves = useMemo(() => moves.slice(0, cursor), [moves, cursor]);

  const moveRows = useMemo(() => {
    const rows = [];
    for (let ply = 0; ply < Math.ceil(displayedMoves.length / 2); ply += 1) {
      const whiteMove = displayedMoves[ply * 2];
      const blackMove = displayedMoves[ply * 2 + 1];
      rows.push(
        <tr key={ply}>
          <td>{ply + 1}</td>
          <td>{whiteMove ? moveToSan(history[ply * 2], whiteMove) : ''}</td>
          <td>{blackMove ? moveToSan(history[ply * 2 + 1], blackMove) : ''}</td>
        </tr>
      );
    }
    return rows;
  }, [displayedMoves, history]);

  const resetBoard = () => {
    const fresh = createInitialGameState();
    setGame(fresh);
    setHistory([cloneGameState(fresh)]);
    setMoves([]);
    setCursor(0);
    setSelectedSquare(null);
    setLegalMoves([]);
    setPromotionMoves([]);
    setShowPromotionModal(false);
  };

  const closePromotionModal = () => {
    setShowPromotionModal(false);
    setPromotionMoves([]);
  };

  useEffect(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      if (showPromotionModal && event.key === 'Escape') {
        closePromotionModal();
      }
      if (!showPromotionModal && event.key === 'Escape') {
        setSelectedSquare(null);
        setLegalMoves([]);
      }
    };

    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, [showPromotionModal]);

  const applyGameMove = (move: Move) => {
    const nextGame = applyMove(game, move);
    const nextHistory = history.slice(0, cursor + 1).concat(cloneGameState(nextGame));
    const nextMoves = moves.slice(0, cursor).concat(move);

    setGame(nextGame);
    setHistory(nextHistory);
    setMoves(nextMoves);
    setCursor(nextHistory.length - 1);
    setSelectedSquare(null);
    setLegalMoves([]);
    closePromotionModal();
  };

  const selectSquare = (square: Square) => {
    const piece = game.board[square];
    if (piece && colorOf(piece) === game.turn) {
      setSelectedSquare(square);
      setLegalMoves(getLegalMoves(game, square));
      return;
    }
    setSelectedSquare(null);
    setLegalMoves([]);
  };

  const trySquareSelection = (square: Square) => {
    const matches = legalMoves.filter((move) => move.to === square);
    if (!selectedSquare || !matches.length) {
      selectSquare(square);
      return;
    }

    if (matches.length === 1) {
      applyGameMove(matches[0]);
      return;
    }

    const promotionCandidates = matches.filter((move) => move.promotion);
    if (promotionCandidates.length === matches.length) {
      setPromotionMoves(promotionCandidates);
      setShowPromotionModal(true);
      return;
    }

    applyGameMove(matches[0]);
  };

  const canCapture = (square: Square) => {
    const piece = game.board[square];
    return !!piece && colorOf(piece) !== game.turn;
  };

  const cellClassName = (square: Square, isLight: boolean) => {
    const classes = [isLight ? 'casilla-blanca' : 'casilla-negra'];
    if (square === selectedSquare) classes.push('casilla-seleccionada');

    const matches = legalMoves.filter((move) => move.to === square);
    if (matches.length) {
      const capture = matches.some((move) => move.flags === 'ep' || canCapture(square));
      classes.push(capture ? 'casilla-captura' : 'casilla-legal');
    }

    return classes.join(' ');
  };

  const gameResult = () => {
    if (isCheckmate(game)) return game.turn === 'b' ? '1-0' : '0-1';
    if (isStalemate(game)) return '1/2-1/2';
    return '*';
  };

  const exportPgn = () => {
    const lines = [];
    for (let ply = 0; ply < Math.ceil(displayedMoves.length / 2); ply += 1) {
      const whiteMove = displayedMoves[ply * 2];
      const blackMove = displayedMoves[ply * 2 + 1];
      let line = `${ply + 1}. ${whiteMove ? moveToSan(history[ply * 2], whiteMove) : ''}`;
      if (blackMove) line += ` ${moveToSan(history[ply * 2 + 1], blackMove)}`;
      lines.push(line.trim());
    }

    const movetext = lines.join(' ');
    const result = gameResult();
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '.');
    const documentText = buildPgnDocument({ date, white: 'Jugador blancas', black: 'Jugador negras' }, movetext, result);

    const blob = new Blob([documentText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `masterbot-${date.replace(/\./g, '')}.pgn`;
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const currentBoard = game.board;

  return (
    <section className="contenido-1 jugar" data-scroll-reveal="rise">
      <h2>Juega una partida</h2>
      <p>Juega una partida de ajedrez en solitario o contra el bot.</p>

      <div className="partida-layout" data-scroll-reveal="rise">
        <div className="partida-tablero-col" data-scroll-reveal="left">
          <div className="tablero" role="grid" aria-label="Tablero de ajedrez">
            {rowLabels.map((rowLabel, rowIndex) => (
              <div key={rowLabel} className="fila" role="row">
                {columnLabels.map((columnLabel, columnIndex) => {
                  const square = `${columnLabel}${rowLabel}`;
                  const isLight = (rowIndex + columnIndex) % 2 === 0;
                  const pieceCode = currentBoard[square];
                  const pieceSrc = pieceCode ? PIECE_SRC[pieceCode] : null;
                  const pieceAlt = pieceCode ? `${pieceCode[1]} ${pieceCode[0] === 'w' ? 'blanco' : 'negro'}` : '';
                  const squareStyle = { '--square-index': rowIndex * 8 + columnIndex } as CSSProperties;

                  return (
                    <div
                      key={square}
                      className={cellClassName(square, isLight)}
                      style={squareStyle}
                      onClick={() => trySquareSelection(square)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(event: ReactKeyboardEvent<HTMLDivElement>) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          trySquareSelection(square);
                        }
                      }}
                    >
                      {pieceSrc && <img className="pieza" src={pieceSrc} alt={pieceAlt} draggable="false" />}
                      <span className={isLight ? 'casilla-nombre-blanca' : 'casilla-nombre-negra'}>{square}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <aside className="panel-partida" aria-label="Registro de la partida" data-scroll-reveal="right">
          <h3 className="panel-partida-titulo">Movimientos</h3>
          <div className="movimientos-scroll">
            <table className="tabla-movimientos">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Blancas</th>
                  <th>Negras</th>
                </tr>
              </thead>
              <tbody>{moveRows}</tbody>
            </table>
          </div>
          <button type="button" className="boton-principal boton-panel" onClick={exportPgn}>
            Exportar PGN
          </button>
        </aside>
      </div>

      <div className="controles">
        <button type="button" className="boton-principal" onClick={resetBoard}>
          Nueva partida
        </button>
        <button type="button" className="boton-principal" onClick={resetBoard}>
          Reiniciar partida
        </button>
        <button
          type="button"
          className="boton-principal"
          onClick={() => {
            if (cursor <= 0) return;
            const previousCursor = cursor - 1;
            setCursor(previousCursor);
            setGame(cloneGameState(history[previousCursor]));
            setSelectedSquare(null);
            setLegalMoves([]);
          }}
          disabled={cursor <= 0}
        >
          Deshacer movimiento
        </button>
        <button
          type="button"
          className="boton-principal"
          onClick={() => {
            if (cursor >= history.length - 1) return;
            const nextCursor = cursor + 1;
            setCursor(nextCursor);
            setGame(cloneGameState(history[nextCursor]));
            setSelectedSquare(null);
            setLegalMoves([]);
          }}
          disabled={cursor >= history.length - 1}
        >
          Rehacer movimiento
        </button>
      </div>

      {showPromotionModal && (
        <div
          className="modal-promocion"
          role="dialog"
          aria-modal="true"
          aria-label="Promoción de peón"
          onClick={(event: ReactMouseEvent<HTMLDivElement>) => {
            if (event.target === event.currentTarget) closePromotionModal();
          }}
        >
          <div className="modal-promocion-inner">
            <div className="modal-promocion-titulo">Selecciona promoción</div>
            <div className="promocion-opciones">
              {promotionMoves.map((move) => {
                const pieceCode = `${game.board[move.from]?.[0] ?? game.turn}${move.promotion}` as PieceCode;
                return (
                  <button key={move.promotion} type="button" onClick={() => applyGameMove(move)}>
                    <img src={PIECE_SRC[pieceCode]} alt={pieceCode} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default ChessBoard;
