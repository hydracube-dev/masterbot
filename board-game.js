import {
    applyMove,
    cloneGameState,
    colorOf,
    createInitialGameState,
    getLegalMoves,
    isCheckmate,
    isStalemate,
    opposite,
    sameMove,
    toSquare
} from './chess-logic.js';
import { buildPgnDocument, moveToSan } from './pgn.js';

/** @typedef {import('./chess-logic.js').GameState} GameState */
/** @typedef {import('./chess-logic.js').Move} Move */

const PIECE_SRC = {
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

/** @param {HTMLElement} cell */
function squareFromCell(cell) {
    const span = cell.querySelector('[class^="casilla-nombre"]');
    return span?.textContent?.trim() ?? '';
}

/** @param {ParentNode} root @param {string} sq */
function cellForSquare(root, sq) {
    const cells = root.querySelectorAll('.tablero .fila > div');
    for (const cell of cells) {
        if (squareFromCell(/** @type {HTMLElement} */ (cell)) === sq) {
            return /** @type {HTMLElement} */ (cell);
        }
    }
    return null;
}

/** @param {HTMLElement} cell */
function clearHighlights(cell) {
    cell.classList.remove('casilla-seleccionada', 'casilla-legal', 'casilla-captura');
}

/** @param {HTMLElement} tablero */
function clearAllHighlights(tablero) {
    tablero.querySelectorAll('.fila > div').forEach((c) => clearHighlights(/** @type {HTMLElement} */ (c)));
}

/** @param {HTMLElement} cell @param {string | null} code */
function setPieceOnCell(cell, code) {
    const existing = cell.querySelector('.pieza');
    if (existing) existing.remove();
    if (!code) return;
    const img = document.createElement('img');
    img.className = 'pieza';
    img.draggable = false;
    img.src = PIECE_SRC[/** @type {keyof typeof PIECE_SRC} */ (code)];
    img.alt = code;
    const label = cell.querySelector('span');
    if (label) cell.insertBefore(img, label);
    else cell.appendChild(img);
}

/** @param {HTMLElement} tablero @param {Record<string, string | null>} board */
function syncDomToBoard(tablero, board) {
    for (let fi = 0; fi < 8; fi += 1) {
        for (let ri = 1; ri <= 8; ri += 1) {
            const sq = String.fromCharCode(97 + fi) + ri;
            const cell = cellForSquare(tablero, sq);
            if (cell) setPieceOnCell(cell, board[sq]);
        }
    }
}

/** @param {GameState} st */
function gameResult(st) {
    if (isCheckmate(st)) return st.turn === 'b' ? '1-0' : '0-1';
    if (isStalemate(st)) return '1/2-1/2';
    return '*';
}

function main() {
    const tablero = document.querySelector('.tablero');
    if (!tablero) return;

    const elTablero = /** @type {HTMLElement} */ (tablero);
    const listaMov = document.getElementById('lista-movimientos');
    const btnExport = document.getElementById('btn-exportar-pgn');
    const modalPromo = document.getElementById('modal-promocion');
    const promoOpts = document.getElementById('promocion-opciones');

    let game = createInitialGameState();
    syncDomToBoard(elTablero, game.board);

    /** @type {GameState[]} */
    let states = [cloneGameState(game)];
    let cursor = 0;
    /** @type {Move[]} */
    let moves = [];

    /** @type {string | null} */
    let selected = null;
    /** @type {Move[]} */
    let legalMovesList = [];

    const btnNueva = document.getElementById('btn-nueva-partida');
    const btnReiniciar = document.getElementById('btn-reiniciar-partida');
    const btnDeshacer = document.getElementById('btn-deshacer');
    const btnRehacer = document.getElementById('btn-rehacer');

    const updateUndoRedoButtons = () => {
        if (btnDeshacer) btnDeshacer.disabled = cursor <= 0;
        if (btnRehacer) btnRehacer.disabled = cursor >= states.length - 1;
    };

    const renderMoveList = () => {
        if (!listaMov) return;
        listaMov.innerHTML = '';
        const slice = moves.slice(0, cursor);
        const nPairs = Math.ceil(slice.length / 2);
        for (let ply = 0; ply < nPairs; ply += 1) {
            const wi = ply * 2;
            const bi = wi + 1;
            const tr = document.createElement('tr');
            const tdN = document.createElement('td');
            tdN.textContent = String(ply + 1);
            const tdW = document.createElement('td');
            const tdB = document.createElement('td');
            const wm = slice[wi];
            if (wm) tdW.textContent = moveToSan(states[wi], wm);
            const bm = slice[bi];
            if (bm) tdB.textContent = moveToSan(states[bi], bm);
            tr.appendChild(tdN);
            tr.appendChild(tdW);
            tr.appendChild(tdB);
            listaMov.appendChild(tr);
        }
        const scrollEl = listaMov.closest('.movimientos-scroll');
        scrollEl?.scrollTo({ top: scrollEl.scrollHeight, behavior: 'smooth' });
    };

    const refreshSelectionUi = () => {
        clearAllHighlights(elTablero);
        if (!selected) return;
        const fromCell = cellForSquare(elTablero, selected);
        if (fromCell) fromCell.classList.add('casilla-seleccionada');

        for (const m of legalMovesList) {
            const c = cellForSquare(elTablero, m.to);
            if (!c) continue;
            const occ = game.board[m.to];
            const capture = m.flags === 'ep' || (occ != null && colorOf(occ) !== game.turn);
            if (capture) c.classList.add('casilla-captura');
            else c.classList.add('casilla-legal');
        }
    };

    const selectSquare = (sq) => {
        const piece = game.board[sq];
        if (piece && colorOf(piece) === game.turn) {
            selected = sq;
            legalMovesList = getLegalMoves(game, sq);
        } else {
            selected = null;
            legalMovesList = [];
        }
        refreshSelectionUi();
    };

    const closePromoModal = () => {
        if (modalPromo) {
            modalPromo.hidden = true;
            modalPromo.setAttribute('aria-hidden', 'true');
        }
    };

    /**
     * @param {Move[]} matches
     * @param {(m: Move) => void} onPick
     */
    const openPromoModal = (matches, onPick) => {
        if (!modalPromo || !promoOpts) return;
        const from = matches[0].from;
        const pc = game.board[from];
        if (!pc) return;
        const col = colorOf(pc);
        promoOpts.innerHTML = '';
        const order = /** @type {const} */ (['Q', 'R', 'B', 'N']);
        for (const pr of order) {
            const mv = matches.find((x) => (x.promotion || '') === pr);
            if (!mv) continue;
            const btn = document.createElement('button');
            btn.type = 'button';
            const img = document.createElement('img');
            const code = `${col}${pr}`;
            img.src = PIECE_SRC[/** @type {keyof typeof PIECE_SRC} */ (code)];
            img.alt = code;
            btn.appendChild(img);
            btn.addEventListener('click', () => {
                closePromoModal();
                onPick(mv);
            });
            promoOpts.appendChild(btn);
        }
        modalPromo.hidden = false;
        modalPromo.setAttribute('aria-hidden', 'false');
    };

    const executeMove = (move) => {
        game = applyMove(game, move);
        moves = moves.slice(0, cursor);
        moves.push(move);
        states = states.slice(0, cursor + 1);
        states.push(cloneGameState(game));
        cursor = states.length - 1;

        syncDomToBoard(elTablero, game.board);
        selected = null;
        legalMovesList = [];
        refreshSelectionUi();
        renderMoveList();
        updateUndoRedoButtons();
    };

    const tryClickDestination = (sq) => {
        const matches = legalMovesList.filter((m) => m.to === sq);
        if (!selected || !matches.length) {
            selectSquare(sq);
            return;
        }

        if (matches.length === 1) {
            executeMove(matches[0]);
            return;
        }

        const proms = matches.filter((m) => m.promotion);
        if (proms.length === matches.length) {
            openPromoModal(matches, executeMove);
            return;
        }

        executeMove(matches[0]);
    };

    elTablero.addEventListener('click', (e) => {
        const target = /** @type {HTMLElement} */ (e.target);
        const cell = target.closest('.fila > div');
        if (!cell || !elTablero.contains(cell)) return;
        const sq = squareFromCell(cell);
        if (!sq) return;
        tryClickDestination(sq);
    });

    document.addEventListener('keydown', (e) => {
        if (modalPromo && !modalPromo.hidden && e.key === 'Escape') {
            closePromoModal();
            return;
        }
        if (e.key === 'Escape') {
            selected = null;
            legalMovesList = [];
            refreshSelectionUi();
        }
    });

    const applySnapshot = (snap) => {
        game = cloneGameState(snap);
        selected = null;
        legalMovesList = [];
        syncDomToBoard(elTablero, game.board);
        refreshSelectionUi();
        renderMoveList();
    };

    const fullReset = () => {
        game = createInitialGameState();
        states = [cloneGameState(game)];
        cursor = 0;
        moves = [];
        selected = null;
        legalMovesList = [];
        syncDomToBoard(elTablero, game.board);
        refreshSelectionUi();
        renderMoveList();
        updateUndoRedoButtons();
        closePromoModal();
    };

    const undo = () => {
        if (cursor <= 0) return;
        cursor -= 1;
        applySnapshot(states[cursor]);
        updateUndoRedoButtons();
    };

    const redo = () => {
        if (cursor >= states.length - 1) return;
        cursor += 1;
        applySnapshot(states[cursor]);
        updateUndoRedoButtons();
    };

    const exportPgn = () => {
        const slice = moves.slice(0, cursor);
        const parts = [];
        for (let ply = 0; ply < Math.ceil(slice.length / 2); ply += 1) {
            const wi = ply * 2;
            const bi = wi + 1;
            let line = `${ply + 1}. ${moveToSan(states[wi], slice[wi])}`;
            if (slice[bi]) line += ` ${moveToSan(states[bi], slice[bi])}`;
            parts.push(line);
        }
        const movetext = parts.join(' ');
        const res = gameResult(game);
        const headers = {
            date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
            white: 'Jugador blancas',
            black: 'Jugador negras'
        };
        const doc = buildPgnDocument(headers, movetext, res);
        const blob = new Blob([doc], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `masterbot-${headers.date.replace(/\./g, '')}.pgn`;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    };

    btnNueva?.addEventListener('click', fullReset);
    btnReiniciar?.addEventListener('click', fullReset);
    btnDeshacer?.addEventListener('click', undo);
    btnRehacer?.addEventListener('click', redo);
    btnExport?.addEventListener('click', exportPgn);

    modalPromo?.addEventListener('click', (e) => {
        if (e.target === modalPromo) closePromoModal();
    });

    updateUndoRedoButtons();
    renderMoveList();
}

main();
