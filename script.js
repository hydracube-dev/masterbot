const stockfish = new Worker('https://cdn.jsdelivr.net/gh/nmrugg/stockfish.js/stockfish.js');
stockfish.postMessage('uci');

const initialPosition = {
    a8: 'bR', b8: 'bN', c8: 'bB', d8: 'bQ', e8: 'bK', f8: 'bB', g8: 'bN', h8: 'bR',
    a7: 'bP', b7: 'bP', c7: 'bP', d7: 'bP', e7: 'bP', f7: 'bP', g7: 'bP', h7: 'bP',
    a2: 'wP', b2: 'wP', c2: 'wP', d2: 'wP', e2: 'wP', f2: 'wP', g2: 'wP', h2: 'wP',
    a1: 'wR', b1: 'wN', c1: 'wB', d1: 'wQ', e1: 'wK', f1: 'wB', g1: 'wN', h1: 'wR'
};

const pieceTypeName = {
    P: 'pawn',
    R: 'rook',
    N: 'knight',
    B: 'bishop',
    Q: 'queen',
    K: 'king'
};

function getSquareElement(square) {
    return Array.from(document.querySelectorAll('.tablero .fila > div')).find((cell) => {
        const squareName = cell.querySelector('span')?.textContent?.trim();
        return squareName === square;
    });
}

function getPieceSources(pieceCode) {
    const color = pieceCode[0] === 'w' ? 'white' : 'black';
    const shortColor = pieceCode[0];
    const typeCode = pieceCode[1];
    const typeName = pieceTypeName[typeCode];
    const extensions = ['png', 'svg', 'webp', 'jpg', 'jpeg'];

    const bases = [
        `${pieceCode}`,
        `${shortColor}_${typeName}`,
        `${typeName}_${shortColor}`,
        `${color}_${typeName}`,
        `${typeName}_${color}`,
        `${shortColor}${typeName}`,
        `${color}-${typeName}`,
        `${typeName}-${color}`
    ];

    return bases.flatMap((base) => extensions.map((ext) => `pieces/${base}.${ext}`));
}

function renderPieceInSquare(squareElement, pieceCode) {
    if (!squareElement) return;

    const pieceImg = document.createElement('img');
    pieceImg.className = 'pieza';
    pieceImg.alt = `Pieza ${pieceCode}`;
    pieceImg.draggable = false;

    const sources = getPieceSources(pieceCode);
    let sourceIndex = 0;

    pieceImg.src = sources[sourceIndex];
    pieceImg.onerror = () => {
        sourceIndex += 1;
        if (sourceIndex < sources.length) {
            pieceImg.src = sources[sourceIndex];
        } else {
            pieceImg.remove();
        }
    };

    squareElement.appendChild(pieceImg);
}

function initBoardPieces() {
    Object.entries(initialPosition).forEach(([square, pieceCode]) => {
        const squareElement = getSquareElement(square);
        renderPieceInSquare(squareElement, pieceCode);
    });
}

initBoardPieces();