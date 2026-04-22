import {
    applyMove,
    colorOf,
    getLegalMoves,
    isCheckmate,
    kingInCheck,
    toSquare
} from './chess-logic.js';

/** @typedef {import('./chess-logic.js').GameState} GameState */
/** @typedef {import('./chess-logic.js').Move} Move */

const PIECE_SAN = /** @type {const} */ ({ N: 'N', B: 'B', R: 'R', Q: 'Q', K: 'K' });

/**
 * @param {GameState} prev
 * @param {Move} move
 * @param {string} typeCode
 */
function sanDisambiguate(prev, move, typeCode) {
    const c = colorOf(/** @type {string} */ (prev.board[move.from]));
    /** @type {string[]} */
    const candidates = [];
    for (let fi = 0; fi < 8; fi += 1) {
        for (let ri = 1; ri <= 8; ri += 1) {
            const sq = toSquare(fi, ri);
            if (prev.board[sq] !== `${c}${typeCode}`) continue;
            const ok = getLegalMoves(prev, sq).some(
                (m) => m.to === move.to
                    && (m.promotion || '') === (move.promotion || '')
                    && (m.flags || '') === (move.flags || '')
            );
            if (ok) candidates.push(sq);
        }
    }
    if (candidates.length <= 1) return '';
    const from = move.from;
    const filePart = from[0];
    const othersSameFile = candidates.filter((s) => s !== from && s[0] === filePart);
    if (!othersSameFile.length) return filePart;
    return filePart + from[1];
}

/**
 * @param {GameState} prev
 * @param {Move} move
 */
export function moveToSan(prev, move) {
    const piece = prev.board[move.from];
    if (!piece) return '';

    const next = applyMove(prev, move);
    const moving = piece[1];
    const capt = move.flags === 'ep' || prev.board[move.to] != null;

    let base = '';

    if (move.flags === 'castle') {
        base = move.to === 'g1' || move.to === 'g8' ? 'O-O' : 'O-O-O';
    } else if (moving === 'P') {
        const dest = move.to;
        if (capt) {
            const fromFile = move.from[0];
            base = `${fromFile}x${dest}`;
        } else {
            base = dest;
        }
        if (move.promotion) base += `=${move.promotion}`;
    } else {
        const letter = PIECE_SAN[/** @type {keyof typeof PIECE_SAN} */ (moving)];
        const dis = sanDisambiguate(prev, move, moving);
        base = `${letter}${dis}${capt ? 'x' : ''}${move.to}`;
    }

    const oppInCheck = kingInCheck(next.board, next.turn);
    const mated = isCheckmate(next);
    if (mated) return `${base}#`;
    if (oppInCheck) return `${base}+`;
    return base;
}

/**
 * @param {{ date: string, white: string, black: string }} headers
 * @param {string} movetext — sin resultado final
 * @param {string} result
 */
export function buildPgnDocument(headers, movetext, result) {
    const res = result === '1-0' || result === '0-1' || result === '1/2-1/2' || result === '*' ? result : '*';
    const body = movetext.trim() ? `${movetext.trim()} ${res}` : res;
    return `[Event "?"]\n[Site "Masterbot"]\n[Date "${headers.date}"]\n[Round "?"]\n[White "${headers.white}"]\n[Black "${headers.black}"]\n[Result "${res}"]\n\n${body}\n`;
}
