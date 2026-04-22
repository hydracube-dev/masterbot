/** @typedef {'w'|'b'} Color */
/** @typedef {'Q'|'R'|'B'|'N'} Promotion */
/** @typedef {{ from: string, to: string, promotion?: Promotion, flags?: 'ep' | 'castle' }} Move */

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

/** @param {string} piece @returns {Color} */
export function colorOf(piece) {
    return /** @type {Color} */ (piece[0]);
}

/** @param {Color} c */
export function opposite(c) {
    return c === 'w' ? 'b' : 'w';
}

/** @typedef {{ K: boolean, Q: boolean }} CastleRights */
/**
 * @typedef {{
 *   board: Record<string, string | null>,
 *   turn: Color,
 *   castling: { w: CastleRights, b: CastleRights },
 *   epSquare: string | null
 * }} GameState
 */

const ROOK_DIRS = /** @type {const} */ ([[1, 0], [-1, 0], [0, 1], [0, -1]]);
const BISHOP_DIRS = /** @type {const} */ ([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
const KNIGHT_DELTAS = /** @type {const} */ ([
    [1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]
]);
const KING_DELTAS = /** @type {const} */ ([
    [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]
]);

/**
 * @param {Record<string, string | null>} board
 * @param {string} sq
 * @param {Color} byColor
 */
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

/** @param {Record<string, string | null>} board @param {Color} color */
export function findKingSquare(board, color) {
    for (let fi = 0; fi < 8; fi += 1) {
        for (let ri = 1; ri <= 8; ri += 1) {
            const sq = toSquare(fi, ri);
            const p = board[sq];
            if (p === `${color}K`) return sq;
        }
    }
    return null;
}

/** @param {Record<string, string | null>} board @param {Color} color */
export function kingInCheck(board, color) {
    const ksq = findKingSquare(board, color);
    if (!ksq) return false;
    return isSquareAttacked(board, ksq, opposite(color));
}

/** @param {Record<string, string | null>} b */
export function cloneBoard(b) {
    return /** @type {Record<string, string | null>} */ ({ ...b });
}

/** @param {GameState} g */
export function cloneGameState(g) {
    return {
        board: cloneBoard(g.board),
        turn: g.turn,
        castling: {
            w: { K: g.castling.w.K, Q: g.castling.w.Q },
            b: { K: g.castling.b.K, Q: g.castling.b.Q }
        },
        epSquare: g.epSquare
    };
}

export function createInitialBoard() {
    /** @type {Record<string, string | null>} */
    const b = {};
    for (let fi = 0; fi < 8; fi += 1) {
        for (let ri = 1; ri <= 8; ri += 1) {
            b[toSquare(fi, ri)] = null;
        }
    }
    Object.assign(b, {
        a8: 'bR', b8: 'bN', c8: 'bB', d8: 'bQ', e8: 'bK', f8: 'bB', g8: 'bN', h8: 'bR',
        a7: 'bP', b7: 'bP', c7: 'bP', d7: 'bP', e7: 'bP', f7: 'bP', g7: 'bP', h7: 'bP',
        a2: 'wP', b2: 'wP', c2: 'wP', d2: 'wP', e2: 'wP', f2: 'wP', g2: 'wP', h2: 'wP',
        a1: 'wR', b1: 'wN', c1: 'wB', d1: 'wQ', e1: 'wK', f1: 'wB', g1: 'wN', h1: 'wR'
    });
    return b;
}

/** @returns {GameState} */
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

/**
 * @param {GameState} state
 * @param {Move} move
 * @returns {GameState}
 */
export function applyMove(state, move) {
    const { from, to, flags } = move;
    const board = cloneBoard(state.board);
    const piece = board[from];
    if (!piece) return cloneGameState(state);

    const c = colorOf(piece);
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
    if (piece === 'wR' && from === 'h1') castling.w.K = false;
    if (piece === 'wR' && from === 'a1') castling.w.Q = false;
    if (piece === 'bR' && from === 'h8') castling.b.K = false;
    if (piece === 'bR' && from === 'a8') castling.b.Q = false;

    const epVictimSq = flags === 'ep'
        ? toSquare(parseSquare(to).f, c === 'w' ? parseSquare(to).r - 1 : parseSquare(to).r + 1)
        : null;
    const capOnBoard = flags === 'ep' ? board[/** @type {string} */ (epVictimSq)] : board[to];
    if (capOnBoard === 'wR' && (flags === 'ep' ? epVictimSq : to) === 'h1') castling.w.K = false;
    if (capOnBoard === 'wR' && (flags === 'ep' ? epVictimSq : to) === 'a1') castling.w.Q = false;
    if (capOnBoard === 'bR' && (flags === 'ep' ? epVictimSq : to) === 'h8') castling.b.K = false;
    if (capOnBoard === 'bR' && (flags === 'ep' ? epVictimSq : to) === 'a8') castling.b.Q = false;

    if (flags === 'ep' && epVictimSq) {
        board[epVictimSq] = null;
    }

    if (flags === 'castle' && piece[1] === 'K') {
        if (to === 'g1') {
            board.h1 = null;
            board.f1 = 'wR';
        } else if (to === 'c1') {
            board.a1 = null;
            board.d1 = 'wR';
        } else if (to === 'g8') {
            board.h8 = null;
            board.f8 = 'bR';
        } else if (to === 'c8') {
            board.a8 = null;
            board.d8 = 'bR';
        }
    }

    board[from] = null;

    let placed = piece;
    if (piece[1] === 'P') {
        const tr = parseSquare(to).r;
        if (piece[0] === 'w' && tr === 8) placed = `w${move.promotion || 'Q'}`;
        else if (piece[0] === 'b' && tr === 1) placed = `b${move.promotion || 'Q'}`;
    }

    board[to] = placed;

    let epSquare = /** @type {string | null} */ (null);
    if (piece[1] === 'P') {
        const dr = parseSquare(to).r - parseSquare(from).r;
        if (Math.abs(dr) === 2) {
            const midR = (parseSquare(from).r + parseSquare(to).r) / 2;
            epSquare = toSquare(parseSquare(from).f, midR);
        }
    }

    return {
        board,
        turn: opposite(c),
        castling,
        epSquare
    };
}

/**
 * @param {GameState} state
 * @param {string} from
 * @returns {Move[]}
 */
export function getPseudoLegalMoves(state, from) {
    const piece = state.board[from];
    if (!piece) return [];

    const c = colorOf(piece);
    const type = piece[1];
    const { f, r } = parseSquare(from);
    /** @type {Move[]} */
    const out = [];

    const add = (to, extra = /** @type {Partial<Move>} */ ({})) => {
        out.push({ from, to, ...extra });
    };

    const addIfValid = (tf, tr, captureOnly = false) => {
        if (!inBounds(tf, tr)) return;
        const tsq = toSquare(tf, tr);
        const target = state.board[tsq];
        if (captureOnly) {
            if (target && colorOf(target) !== c) add(tsq);
            return;
        }
        if (!target) add(tsq);
        else if (colorOf(target) !== c) add(tsq);
    };

    if (type === 'P') {
        const dir = c === 'w' ? 1 : -1;
        const oneR = r + dir;
        const promos = /** @type {Promotion[]} */ (['Q', 'R', 'B', 'N']);

        const tryPawnStep = (tf, tr, isCapture) => {
            if (!inBounds(tf, tr)) return;
            const tsq = toSquare(tf, tr);
            const target = state.board[tsq];
            if (isCapture) {
                if (!target || colorOf(target) === c) return;
            } else if (target) return;

            if (c === 'w' && tr === 8) promos.forEach((p) => add(tsq, { promotion: p }));
            else if (c === 'b' && tr === 1) promos.forEach((p) => add(tsq, { promotion: p }));
            else add(tsq);
        };

        if (inBounds(f, oneR) && !state.board[toSquare(f, oneR)]) {
            tryPawnStep(f, oneR, false);
            const startRank = c === 'w' ? 2 : 7;
            const twoR = r + 2 * dir;
            if (r === startRank && inBounds(f, twoR) && !state.board[toSquare(f, twoR)]) {
                add(toSquare(f, twoR));
            }
        }

        tryPawnStep(f - 1, r + dir, true);
        tryPawnStep(f + 1, r + dir, true);

        if (state.epSquare) {
            const epSq = state.epSquare;
            const { f: epf, r: epr } = parseSquare(epSq);
            if (c === 'w' && r === 5) {
                const capSq = toSquare(epf, epr - 1);
                if (state.board[capSq] === 'bP' && Math.abs(f - epf) === 1) add(epSq, { flags: 'ep' });
            }
            if (c === 'b' && r === 4) {
                const capSq = toSquare(epf, epr + 1);
                if (state.board[capSq] === 'wP' && Math.abs(f - epf) === 1) add(epSq, { flags: 'ep' });
            }
        }
        return out;
    }

    if (type === 'N') {
        for (const [df, dr] of KNIGHT_DELTAS) addIfValid(f + df, r + dr);
        return out;
    }

    if (type === 'K') {
        for (const [df, dr] of KING_DELTAS) addIfValid(f + df, r + dr);

        if (c === 'w' && from === 'e1') {
            if (state.castling.w.K && !state.board.f1 && !state.board.g1 && state.board.h1 === 'wR') {
                add('g1', { flags: 'castle' });
            }
            if (state.castling.w.Q && !state.board.d1 && !state.board.c1 && !state.board.b1 && state.board.a1 === 'wR') {
                add('c1', { flags: 'castle' });
            }
        }
        if (c === 'b' && from === 'e8') {
            if (state.castling.b.K && !state.board.f8 && !state.board.g8 && state.board.h8 === 'bR') {
                add('g8', { flags: 'castle' });
            }
            if (state.castling.b.Q && !state.board.d8 && !state.board.c8 && !state.board.b8 && state.board.a8 === 'bR') {
                add('c8', { flags: 'castle' });
            }
        }
        return out;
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
                    if (colorOf(target) !== c) add(tsq);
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

    return out;
}

/** @param {Move} a @param {Move} b */
export function sameMove(a, b) {
    return a.from === b.from && a.to === b.to && (a.promotion || null) === (b.promotion || null)
        && (a.flags || null) === (b.flags || null);
}

/**
 * @param {GameState} state
 * @param {Move} move
 */
function kingCastlePathOk(state, move) {
    const piece = state.board[move.from];
    if (!piece || piece[1] !== 'K' || move.flags !== 'castle') return true;
    const c = colorOf(piece);
    if (c === 'w' && move.from === 'e1' && move.to === 'g1') {
        return castlePathSafe(state, 'w', ['e1', 'f1', 'g1'], 'wK');
    }
    if (c === 'w' && move.from === 'e1' && move.to === 'c1') {
        return castlePathSafe(state, 'w', ['e1', 'd1', 'c1'], 'wK');
    }
    if (c === 'b' && move.from === 'e8' && move.to === 'g8') {
        return castlePathSafe(state, 'b', ['e8', 'f8', 'g8'], 'bK');
    }
    if (c === 'b' && move.from === 'e8' && move.to === 'c8') {
        return castlePathSafe(state, 'b', ['e8', 'd8', 'c8'], 'bK');
    }
    return true;
}

/** @param {GameState} state @param {Color} side @param {string[]} squares @param {string} kingPiece */
function castlePathSafe(state, side, squares, kingPiece) {
    const fromK = findKingSquare(state.board, side);
    if (!fromK) return false;
    for (const sq of squares) {
        const tb = cloneBoard(state.board);
        tb[fromK] = null;
        tb[sq] = kingPiece;
        if (isSquareAttacked(tb, sq, opposite(side))) return false;
    }
    return true;
}

/**
 * @param {GameState} state
 * @param {string} from
 */
export function getLegalMoves(state, from) {
    const piece = state.board[from];
    if (!piece || colorOf(piece) !== state.turn) return [];

    const pseudo = getPseudoLegalMoves(state, from);
    /** @type {Move[]} */
    const legal = [];

    for (const mv of pseudo) {
        if (!kingCastlePathOk(state, mv)) continue;
        const next = applyMove(state, mv);
        if (!kingInCheck(next.board, state.turn)) legal.push(mv);
    }
    return legal;
}

/**
 * @param {GameState} state
 * @param {Move} move
 */
export function isLegalMove(state, move) {
    return getLegalMoves(state, move.from).some((m) => sameMove(m, move));
}

/** @param {GameState} state */
export function hasAnyLegalMove(state) {
    for (let fi = 0; fi < 8; fi += 1) {
        for (let ri = 1; ri <= 8; ri += 1) {
            const sq = toSquare(fi, ri);
            const p = state.board[sq];
            if (p && colorOf(p) === state.turn && getLegalMoves(state, sq).length > 0) return true;
        }
    }
    return false;
}

/** @param {GameState} state — lado con el turno está en jaque mate */
export function isCheckmate(state) {
    return kingInCheck(state.board, state.turn) && !hasAnyLegalMove(state);
}

/** @param {GameState} state */
export function isStalemate(state) {
    return !kingInCheck(state.board, state.turn) && !hasAnyLegalMove(state);
}
