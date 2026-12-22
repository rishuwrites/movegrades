import openingsData from '../data/openings.json';
import { GameAnalysis, OpeningEntry } from '../types/chess';

const OPENINGS: OpeningEntry[] = openingsData as OpeningEntry[];

function normalizeFenKey(fen: string): string {
  // Position + turn + castling + en-passant (ignore halfmove/fullmove clocks for transpositions)
  return fen.split(' ').slice(0, 4).join(' ');
}

const OPENING_BY_FEN = new Map<string, OpeningEntry>();
for (const entry of OPENINGS) {
  OPENING_BY_FEN.set(normalizeFenKey(entry.fen), entry);
}

export const openingService = {
  getAllOpenings(): OpeningEntry[] {
    return OPENINGS;
  },

  matchFen(fen: string): OpeningEntry | null {
    return OPENING_BY_FEN.get(normalizeFenKey(fen)) ?? null;
  },

  searchOpenings(query: string): OpeningEntry[] {
    const q = query.trim().toLowerCase();
    if (!q) return OPENINGS;
    return OPENINGS.filter(
      (o) =>
        o.eco.toLowerCase().includes(q) ||
        o.name.toLowerCase().includes(q) ||
        o.moves.toLowerCase().includes(q),
    );
  },

  computeOpeningStats(analyses: GameAnalysis[], playerFilter?: string) {
    interface StatAccum {
      eco: string;
      name: string;
      games: number;
      wins: number;
      draws: number;
      losses: number;
      accuracySum: number;
    }

    const map = new Map<string, StatAccum>();
    const filter = playerFilter?.trim().toLowerCase();

    for (const a of analyses) {
      const eco = a.game.eco || 'A00';
      const name = a.game.openingName || 'Unclassified Opening';
      const key = `${eco}::${name}`;
      const cur = map.get(key) ?? {
        eco,
        name,
        games: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        accuracySum: 0,
      };

      const isBlack = filter
        ? a.game.black.toLowerCase().includes(filter) &&
          !a.game.white.toLowerCase().includes(filter)
        : false;

      cur.games += 1;
      cur.accuracySum += isBlack ? a.summary.blackAccuracy : a.summary.whiteAccuracy;

      if (a.game.result === '1/2-1/2') {
        cur.draws += 1;
      } else if (
        (a.game.result === '1-0' && !isBlack) ||
        (a.game.result === '0-1' && isBlack)
      ) {
        cur.wins += 1;
      } else if (a.game.result === '1-0' || a.game.result === '0-1') {
        cur.losses += 1;
      }

      map.set(key, cur);
    }

    return Array.from(map.values())
      .map((s) => ({
        ...s,
        winRate: s.games > 0 ? Math.round((s.wins / s.games) * 100) : 0,
        avgAccuracy: s.games > 0 ? Number((s.accuracySum / s.games).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.games - a.games || b.winRate - a.winRate);
  },
};
