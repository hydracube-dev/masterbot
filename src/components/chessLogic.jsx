const FILES = 'abcdefgh';

/** @param {string} sq */
export function parseSquare(sq) {
    return { f: sq.charCodeAt(0) - 97, r: Number(sq[1]) };
}

/** @param {number} f @param {number} r */
export function toSquare(f, r) {
    return FILES[f] + r;
}

/** @param {number} f @param {number} r */
export function inBounds(f, r) {
    return f >= 0 && f < 8 && r >= 1 && r <= 8;
}

/** @param {string} piece @returns {'w'|'b'} */
export function colorOf(piece) {
    return piece[0];
}

/** @param {'w'|'b'} c */
export function opposite(c) {
    return c === 'w' ? 'b' : 'w';
}

/** @typedef {{ K: boolean, Q: boolean }} CastleRights */
/**
 * @typedef {{
 *   board: Record<string, string | null>,
 *   turn: 'w' | 'b',
 *   castling: { w: CastleRights, b: CastleRights },
 *   epSquare: string | null
 * }} GameState
 */

const ROOK_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const BISHOP_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const KNIGHT_DELTAS = [
    [1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]
];
const KING_DELTAS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** @param {Record<string, string | null>} board */
export function cloneBoard(board) {
    return { ...board };
}

/** @param {GameState} state */
export function cloneGameState(state) {
    return {
        board: cloneBoard(state.board),
        turn: state.turn,
        castling: {
            w: { K: state.castling.w.K, Q: state.castling.w.Q },
            b: { K: state.castling.b.K, Q: state.castling.b.Q }
        },
        epSquare: state.epSquare
    };
}

export function createInitialBoard() {
    const board = {};
    for (let f = 0; f < 8; f += 1) {
        for (let r = 1; r <= 8; r += 1) {
            board[toSquare(f, r)] = null;
        }
    }
    Object.assign(board, {
        a8: 'bR', b8: 'bN', c8: 'bB', d8: 'bQ', e8: 'bK', f8: 'bB', g8: 'bN', h8: 'bR',
        a7: 'bP', b7: 'bP', c7: 'bP', d7: 'bP', e7: 'bP', f7: 'bP', g7: 'bP', h7: 'bP',
        a2: 'wP', b2: 'wP', c2: 'wP', d2: 'wP', e2: 'wP', f2: 'wP', g2: 'wP', h2: 'wP',
        a1: 'wR', b1: 'wN', c1: 'wB', d1: 'wQ', e1: 'wK', f1: 'wB', g1: 'wN', h1: 'wR'
    });
    return board;
}

export function createInitialGameState() {
    return {
        board: createInitialBoard(),
        turn: 'w',
        castling: {
            w: { K: true, Q: true },
            b: { K: true, Q: true }
        },
        epSquare: null
    };
}

/** @param {GameState} state @param {Move} move */
export function applyMove(state, move) {
    const board = cloneBoard(state.board);
    const piece = board[move.from];
    if (!piece) return cloneGameState(state);

    const color = colorOf(piece);
    const castling = {
        w: { K: state.castling.w.K, Q: state.castling.w.Q },
        b: { K: state.castling.b.K, Q: state.castling.b.Q }
    };

    if (piece === 'wK') {
        castling.w.K = false;
        castling.w.Q = false;
    }
    if (piece === 'bK') {
        castling.b.K = false;
        castling.b.Q = false;
    }
    if (piece === 'wR' && move.from === 'h1') castling.w.K = false;
    if (piece === 'wR' && move.from === 'a1') castling.w.Q = false;
    if (piece === 'bR' && move.from === 'h8') castling.b.K = false;
    if (piece === 'bR' && move.from === 'a8') castling.b.Q = false;

    const epVictim = move.flags === 'ep'
        ? toSquare(parseSquare(move.to).f, color === 'w' ? parseSquare(move.to).r - 1 : parseSquare(move.to).r + 1)
        : null;
    const capOnBoard = move.flags === 'ep' ? board[epVictim] : board[move.to];
    if (capOnBoard === 'wR' && (move.flags === 'ep' ? epVictim : move.to) === 'h1') castling.w.K = false;
    if (capOnBoard === 'wR' && (move.flags === 'ep' ? epVictim : move.to) === 'a1') castling.w.Q = false;
    if (capOnBoard === 'bR' && (move.flags === 'ep' ? epVictim : move.to) === 'h8') castling.b.K = false;
    if (capOnBoard === 'bR' && (move.flags === 'ep' ? epVictim : move.to) === 'a8') castling.b.Q = false;

    if (move.flags === 'ep' && epVictim) {
        board[epVictim] = null;
    }

    if (move.flags === 'castle' && piece[1] === 'K') {
        if (move.to === 'g1') {
            board.h1 = null;
            board.f1 = 'wR';
        } else if (move.to === 'c1') {
            board.a1 = null;
            board.d1 = 'wR';
        } else if (move.to === 'g8') {
            board.h8 = null;
            board.f8 = 'bR';
        } else if (move.to === 'c8') {
            board.a8 = null;
            board.d8 = 'bR';
        }
    }

    board[move.from] = null;
    let placed = piece;
    if (piece[1] === 'P') {
        const targetRank = parseSquare(move.to).r;
        if (piece[0] === 'w' && targetRank === 8) placed = `w${move.promotion || 'Q'}`;
        else if (piece[0] === 'b' && targetRank === 1) placed = `b${move.promotion || 'Q'}`;
    }
    board[move.to] = placed;

    let epSquare = null;
    if (piece[1] === 'P') {
        const deltaRank = parseSquare(move.to).r - parseSquare(move.from).r;
        if (Math.abs(deltaRank) === 2) {
            const midRank = (parseSquare(move.from).r + parseSquare(move.to).r) / 2;
            epSquare = toSquare(parseSquare(move.from).f, midRank);
        }
    }

    return {
        board,
        turn: opposite(color),
        castling,
        epSquare
    };
}

/** @param {GameState} state @param {string} from */
export function getPseudoLegalMoves(state, from) {
    const piece = state.board[from];
    if (!piece) return [];
    const color = colorOf(piece);
    const type = piece[1];
    const { f, r } = parseSquare(from);
    const moves = [];

    const add = (to, extra = {}) => {
        moves.push({ from, to, ...extra });
    };

    const addIfValid = (tf, tr, captureOnly = false) => {
        if (!inBounds(tf, tr)) return;
        const tsq = toSquare(tf, tr);
        const target = state.board[tsq];
        if (captureOnly) {
            if (target && colorOf(target) !== color) add(tsq);
            return;
        }
        if (!target) add(tsq);
        else if (colorOf(target) !== color) add(tsq);
    };

    if (type === 'P') {
        const direction = color === 'w' ? 1 : -1;
        const oneRank = r + direction;
        const promotions = ['Q', 'R', 'B', 'N'];

        const tryPawnStep = (tf, tr, isCapture) => {
            if (!inBounds(tf, tr)) return;
            const tsq = toSquare(tf, tr);
            const target = state.board[tsq];
            if (isCapture) {
                if (!target || colorOf(target) === color) return;
            } else if (target) return;

            if (color === 'w' && tr === 8) promotions.forEach((p) => add(tsq, { promotion: p }));
            else if (color === 'b' && tr === 1) promotions.forEach((p) => add(tsq, { promotion: p }));
            else add(tsq);
        };

        if (inBounds(f, oneRank) && !state.board[toSquare(f, oneRank)]) {
            tryPawnStep(f, oneRank, false);
            const startRank = color === 'w' ? 2 : 7;
            const twoRank = r + 2 * direction;
            if (r === startRank && inBounds(f, twoRank) && !state.board[toSquare(f, twoRank)]) {
                add(toSquare(f, twoRank));
            }
        }

        tryPawnStep(f - 1, r + direction, true);
        tryPawnStep(f + 1, r + direction, true);

        if (state.epSquare) {
            const { f: epf, r: epr } = parseSquare(state.epSquare);
            if (color === 'w' && r === 5) {
                const capSq = toSquare(epf, epr - 1);
                if (state.board[capSq] === 'bP' && Math.abs(f - epf) === 1) add(state.epSquare, { flags: 'ep' });
            }
            if (color === 'b' && r === 4) {
                const capSq = toSquare(epf, epr + 1);
                if (state.board[capSq] === 'wP' && Math.abs(f - epf) === 1) add(state.epSquare, { flags: 'ep' });
            }
        }

        return moves;
    }

    if (type === 'N') {
        for (const [df, dr] of KNIGHT_DELTAS) addIfValid(f + df, r + dr);
        return moves;
    }

    if (type === 'K') {
        for (const [df, dr] of KING_DELTAS) addIfValid(f + df, r + dr);

        if (color === 'w' && from === 'e1') {
            if (state.castling.w.K && !state.board.f1 && !state.board.g1 && state.board.h1 === 'wR') add('g1', { flags: 'castle' });
            if (state.castling.w.Q && !state.board.d1 && !state.board.c1 && !state.board.b1 && state.board.a1 === 'wR') add('c1', { flags: 'castle' });
        }
        if (color === 'b' && from === 'e8') {
            if (state.castling.b.K && !state.board.f8 && !state.board.g8 && state.board.h8 === 'bR') add('g8', { flags: 'castle' });
            if (state.castling.b.Q && !state.board.d8 && !state.board.c8 && !state.board.b8 && state.board.a8 === 'bR') add('c8', { flags: 'castle' });
        }
        return moves;
    }

    const slide = (dirs) => {
        for (const [df, dr] of dirs) {
            let nf = f + df;
            let nr = r + dr;
            while (inBounds(nf, nr)) {
                const tsq = toSquare(nf, nr);
                const target = state.board[tsq];
                if (!target) {
                    add(tsq);
                } else {
                    if (colorOf(target) !== color) add(tsq);
                    break;
                }
                nf += df;
                nr += dr;
            }
        }
    };

    if (type === 'R') slide(ROOK_DIRS);
    else if (type === 'B') slide(BISHOP_DIRS);
    else if (type === 'Q') {
        slide(ROOK_DIRS);
        slide(BISHOP_DIRS);
    }

    return moves;
}

/** @param {Move} a @param {Move} b */
export function sameMove(a, b) {
    return a.from === b.from && a.to === b.to
        && (a.promotion || null) === (b.promotion || null)
        && (a.flags || null) === (b.flags || null);
}

function castlePathSafe(state, side, squares, kingPiece) {
    const kingSquare = findKingSquare(state.board, side);
    if (!kingSquare) return false;
    for (const square of squares) {
        const testBoard = cloneBoard(state.board);
        testBoard[kingSquare] = null;
        testBoard[square] = kingPiece;
        if (isSquareAttacked(testBoard, square, opposite(side))) return false;
    }
    return true;
}

function kingCastlePathOk(state, move) {
    const piece = state.board[move.from];
    if (!piece || piece[1] !== 'K' || move.flags !== 'castle') return true;
    const color = colorOf(piece);
    if (color === 'w' && move.from === 'e1' && move.to === 'g1') {
        return castlePathSafe(state, 'w', ['e1', 'f1', 'g1'], 'wK');
    }
    if (color === 'w' && move.from === 'e1' && move.to === 'c1') {
        return castlePathSafe(state, 'w', ['e1', 'd1', 'c1'], 'wK');
    }
    if (color === 'b' && move.from === 'e8' && move.to === 'g8') {
        return castlePathSafe(state, 'b', ['e8', 'f8', 'g8'], 'bK');
    }
    if (color === 'b' && move.from === 'e8' && move.to === 'c8') {
        return castlePathSafe(state, 'b', ['e8', 'd8', 'c8'], 'bK');
    }
    return true;
}

export function getLegalMoves(state, from) {
    const piece = state.board[from];
    if (!piece || colorOf(piece) !== state.turn) return [];
    return getPseudoLegalMoves(state, from).filter((move) => {
        if (!kingCastlePathOk(state, move)) return false;
        const next = applyMove(state, move);
        return !kingInCheck(next.board, state.turn);
    });
}

export function isLegalMove(state, move) {
    return getLegalMoves(state, move.from).some((candidate) => sameMove(candidate, move));
}

export function hasAnyLegalMove(state) {
    for (let f = 0; f < 8; f += 1) {
        for (let r = 1; r <= 8; r += 1) {
            const sq = toSquare(f, r);
            const piece = state.board[sq];
            if (piece && colorOf(piece) === state.turn && getLegalMoves(state, sq).length > 0) return true;
        }
    }
    return false;
}

export function findKingSquare(board, color) {
    for (let f = 0; f < 8; f += 1) {
        for (let r = 1; r <= 8; r += 1) {
            const sq = toSquare(f, r);
            if (board[sq] === `${color}K`) return sq;
        }
    }
    return null;
}

export function kingInCheck(board, color) {
    const kingSquare = findKingSquare(board, color);
    if (!kingSquare) return false;
    return isSquareAttacked(board, kingSquare, opposite(color));
}

export function isCheckmate(state) {
    return kingInCheck(state.board, state.turn) && !hasAnyLegalMove(state);
}

export function isStalemate(state) {
    return !kingInCheck(state.board, state.turn) && !hasAnyLegalMove(state);
}

export function isSquareAttacked(board, sq, byColor) {
    const { f, r } = parseSquare(sq);
    const pr = byColor === 'w' ? r - 1 : r + 1;
    for (const df of [-1, 1]) {
        const pf = f + df;
        if (inBounds(pf, pr)) {
            const p = board[toSquare(pf, pr)];
            if (p && colorOf(p) === byColor && p[1] === 'P') return true;
        }
    }

    for (const [df, dr] of KNIGHT_DELTAS) {
        const nf = f + df;
        const nr = r + dr;
        if (!inBounds(nf, nr)) continue;
        const p = board[toSquare(nf, nr)];
        if (p && colorOf(p) === byColor && p[1] === 'N') return true;
    }

    for (const [df, dr] of KING_DELTAS) {
        const kf = f + df;
        const kr = r + dr;
        if (!inBounds(kf, kr)) continue;
        const p = board[toSquare(kf, kr)];
        if (p && colorOf(p) === byColor && p[1] === 'K') return true;
    }

    for (const [df, dr] of ROOK_DIRS) {
        let nf = f + df;
        let nr = r + dr;
        while (inBounds(nf, nr)) {
            const p = board[toSquare(nf, nr)];
            if (p) {
                if (colorOf(p) === byColor && (p[1] === 'R' || p[1] === 'Q')) return true;
                break;
            }
            nf += df;
            nr += dr;
        }
    }

    for (const [df, dr] of BISHOP_DIRS) {
        let nf = f + df;
        let nr = r + dr;
        while (inBounds(nf, nr)) {
            const p = board[toSquare(nf, nr)];
            if (p) {
                if (colorOf(p) === byColor && (p[1] === 'B' || p[1] === 'Q')) return true;
                break;
            }
            nf += df;
            nr += dr;
        }
    }

    return false;
}
