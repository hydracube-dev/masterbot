import { applyMove, colorOf, getLegalMoves, isCheckmate, kingInCheck, toSquare } from './chessLogic';
import type { GameState, Move, Square } from './chessLogic';

const PIECE_SAN: Record<string, string> = { N: 'N', B: 'B', R: 'R', Q: 'Q', K: 'K' };

type PgnHeaders = {
    date: string;
    white: string;
    black: string;
};

function sanDisambiguate(prev: GameState, move: Move, typeCode: string): string {
    const piece = prev.board[move.from];
    if (!piece) return '';

    const color = colorOf(piece);
    const candidates: Square[] = [];

    for (let f = 0; f < 8; f += 1) {
        for (let r = 1; r <= 8; r += 1) {
            const sq = toSquare(f, r);
            if (prev.board[sq] !== `${color}${typeCode}`) continue;
            const ok = getLegalMoves(prev, sq).some(
                (candidate) => candidate.to === move.to
                    && (candidate.promotion || '') === (move.promotion || '')
                    && (candidate.flags || '') === (move.flags || '')
            );
            if (ok) candidates.push(sq);
        }
    }

    if (candidates.length <= 1) return '';
    const from = move.from;
    const filePart = from[0];
    const othersSameFile = candidates.filter((sq) => sq !== from && sq[0] === filePart);
    if (!othersSameFile.length) return filePart;
    return `${filePart}${from[1]}`;
}

export function moveToSan(prev: GameState, move: Move): string {
    const piece = prev.board[move.from];
    if (!piece) return '';

    const next = applyMove(prev, move);
    const type = piece[1];
    const capture = move.flags === 'ep' || prev.board[move.to] != null;
    let base = '';

    if (move.flags === 'castle') {
        base = move.to === 'g1' || move.to === 'g8' ? 'O-O' : 'O-O-O';
    } else if (type === 'P') {
        if (capture) {
            base = `${move.from[0]}x${move.to}`;
        } else {
            base = move.to;
        }
        if (move.promotion) base += `=${move.promotion}`;
    } else {
        const letter = PIECE_SAN[type];
        const disambiguation = sanDisambiguate(prev, move, type);
        base = `${letter}${disambiguation}${capture ? 'x' : ''}${move.to}`;
    }

    const opponentInCheck = kingInCheck(next.board, next.turn);
    const mated = isCheckmate(next);
    if (mated) return `${base}#`;
    if (opponentInCheck) return `${base}+`;
    return base;
}

export function buildPgnDocument(headers: PgnHeaders, movetext: string, result: string): string {
    const finalResult = ['1-0', '0-1', '1/2-1/2', '*'].includes(result) ? result : '*';
    const body = movetext.trim() ? `${movetext.trim()} ${finalResult}` : finalResult;

    return `[Event "?"]\n[Site "Masterbot"]\n[Date "${headers.date}"]\n[Round "?"]\n[White "${headers.white}"]\n[Black "${headers.black}"]\n[Result "${finalResult}"]\n\n${body}\n`;
}
