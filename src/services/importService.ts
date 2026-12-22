import { Chess } from 'chess.js';
import { GameMetadata, LinkedProfiles } from '../types/chess';

export interface ChessComArchiveFilter {
  username: string;
  year: number;
  month: number; // 1-12
  timeClass?: 'all' | 'bullet' | 'blitz' | 'rapid' | 'daily';
}

export interface LichessFilter {
  username: string;
  max?: number;
  perfType?: 'all' | 'bullet' | 'blitz' | 'rapid' | 'classical';
  rated?: 'all' | 'true' | 'false';
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function parsePgnToGameMetadata(
  pgnText: string,
  source: GameMetadata['source'] = 'pgn',
  overrides?: Partial<GameMetadata>,
): GameMetadata {
  const chess = new Chess();
  chess.loadPgn(pgnText.trim());
  const headers = chess.header();

  const white = headers.White || overrides?.white || 'White';
  const black = headers.Black || overrides?.black || 'Black';
  const whiteElo = headers.WhiteElo ? parseInt(headers.WhiteElo, 10) : overrides?.whiteElo;
  const blackElo = headers.BlackElo ? parseInt(headers.BlackElo, 10) : overrides?.blackElo;

  return {
    id: overrides?.id || makeId(source),
    source,
    white,
    black,
    whiteElo: Number.isFinite(whiteElo) ? whiteElo : undefined,
    blackElo: Number.isFinite(blackElo) ? blackElo : undefined,
    result: headers.Result || overrides?.result || '*',
    date: headers.Date || overrides?.date,
    timeControl: headers.TimeControl || overrides?.timeControl,
    event: headers.Event || overrides?.event,
    url: headers.Link || overrides?.url,
    eco: headers.ECO || overrides?.eco,
    openingName: headers.Opening || overrides?.openingName,
    pgn: pgnText.trim(),
    initialFen: headers.FEN || overrides?.initialFen,
    officialAccuracies: overrides?.officialAccuracies,
    createdAt: overrides?.createdAt ?? Date.now(),
  };
}

export function parseFenToGameMetadata(fen: string, title = 'Custom Position'): GameMetadata {
  const chess = new Chess(fen.trim());
  const normalizedFen = chess.fen();
  const pgn = `[Event "${title}"]\n[FEN "${normalizedFen}"]\n[SetUp "1"]\n\n*`;
  return {
    id: makeId('fen'),
    source: 'fen',
    white: 'White',
    black: 'Black',
    result: '*',
    event: title,
    pgn,
    initialFen: normalizedFen,
    createdAt: Date.now(),
  };
}

export async function fetchLinkedProfileStats(
  chessComUsername: string,
  lichessUsername: string,
): Promise<Partial<LinkedProfiles>> {
  const result: Partial<LinkedProfiles> = {
    lastFetchedAt: Date.now(),
  };

  const cc = chessComUsername.trim().toLowerCase();
  if (cc) {
    try {
      const [profileRes, statsRes] = await Promise.all([
        fetch(`https://api.chess.com/pub/player/${encodeURIComponent(cc)}`),
        fetch(`https://api.chess.com/pub/player/${encodeURIComponent(cc)}/stats`),
      ]);
      if (profileRes.ok) {
        const p = (await profileRes.json()) as { avatar?: string };
        result.chessComAvatar = p.avatar;
      }
      if (statsRes.ok) {
        const s = (await statsRes.json()) as {
          chess_rapid?: { last?: { rating?: number } };
          chess_blitz?: { last?: { rating?: number } };
          chess_bullet?: { last?: { rating?: number } };
        };
        result.chessComRapid = s.chess_rapid?.last?.rating;
        result.chessComBlitz = s.chess_blitz?.last?.rating;
        result.chessComBullet = s.chess_bullet?.last?.rating;
      }
    } catch {
      // Ignore network errors offline
    }
  }

  const li = lichessUsername.trim();
  if (li) {
    try {
      const res = await fetch(`https://lichess.org/api/user/${encodeURIComponent(li)}`);
      if (res.ok) {
        const u = (await res.json()) as {
          perfs?: {
            rapid?: { rating?: number };
            blitz?: { rating?: number };
            bullet?: { rating?: number };
          };
        };
        result.lichessRapid = u.perfs?.rapid?.rating;
        result.lichessBlitz = u.perfs?.blitz?.rating;
        result.lichessBullet = u.perfs?.bullet?.rating;
      }
    } catch {
      // Ignore
    }
  }

  return result;
}

export async function fetchChessComGames(filter: ChessComArchiveFilter): Promise<GameMetadata[]> {
  const user = filter.username.trim().toLowerCase();
  if (!user) throw new Error('Enter a Chess.com username.');
  const mm = String(filter.month).padStart(2, '0');
  const url = `https://api.chess.com/pub/player/${encodeURIComponent(user)}/games/${filter.year}/${mm}`;

  const res = await fetch(url).catch(() => {
    throw new Error(
      'Chess.com API was blocked by network/CORS/anti-bot protection. Copy the game PGN from Chess.com and use the PGN tab (100% offline).',
    );
  });
  if (res.status === 403) {
    throw new Error(
      'Chess.com temporarily blocked this request (HTTP 403). Copy the game PGN from Chess.com and paste it in the PGN tab (100% offline).',
    );
  }
  if (!res.ok) {
    throw new Error(`Chess.com API returned ${res.status}. Check username and month, or paste the PGN offline.`);
  }

  const data = (await res.json()) as {
    games?: Array<{
      url?: string;
      pgn?: string;
      time_class?: string;
      time_control?: string;
      end_time?: number;
      rules?: string;
      accuracies?: { white?: number; black?: number };
      white?: { username?: string; rating?: number; result?: string };
      black?: { username?: string; rating?: number; result?: string };
    }>;
  };

  const rawGames = (data.games ?? []).filter((g) => {
    if (!g.pgn || (g.rules && g.rules !== 'chess')) return false;
    if (filter.timeClass && filter.timeClass !== 'all') {
      return g.time_class === filter.timeClass;
    }
    return true;
  });

  return rawGames
    .reverse()
    .slice(0, 30)
    .map((g) =>
      parsePgnToGameMetadata(g.pgn!, 'chesscom', {
        id: `cc-${g.url?.split('/').pop() || makeId('cc')}`,
        white: g.white?.username || 'White',
        black: g.black?.username || 'Black',
        whiteElo: g.white?.rating,
        blackElo: g.black?.rating,
        timeControl: g.time_control || g.time_class,
        url: g.url,
        officialAccuracies: g.accuracies,
        createdAt: g.end_time ? g.end_time * 1000 : Date.now(),
      }),
    );
}

export async function fetchChessComGameByUrl(urlOrId: string): Promise<GameMetadata> {
  const clean = urlOrId.trim();
  const match = clean.match(/chess\.com\/(?:game\/)?(live|daily)\/(\d+)/i);
  const gameType = match?.[1]?.toLowerCase() === 'daily' ? 'daily' : 'live';
  const gameId = match?.[2] || (/^\d{6,}$/.test(clean) ? clean : '');
  if (!gameId) {
    throw new Error('Invalid Chess.com game URL (e.g. https://www.chess.com/game/live/123456789).');
  }

  const endpoint =
    gameType === 'daily'
      ? `https://api.chess.com/pub/daily/game/${gameId}`
      : `https://api.chess.com/pub/live/game/${gameId}`;

  const res = await fetch(endpoint);
  if (!res.ok) {
    throw new Error(`Chess.com game ${gameId} returned HTTP ${res.status}.`);
  }
  const obj = (await res.json()) as {
    url?: string;
    pgn?: string;
    time_control?: string;
    time_class?: string;
    accuracies?: { white?: number; black?: number };
    players?: {
      top?: { username?: string; rating?: number };
      bottom?: { username?: string; rating?: number };
    };
  };
  if (!obj.pgn) {
    throw new Error('Chess.com public endpoint did not return a PGN for this game.');
  }

  return parsePgnToGameMetadata(obj.pgn, 'chesscom', {
    id: `cc-${gameId}`,
    url: obj.url || `https://www.chess.com/game/${gameType}/${gameId}`,
    timeControl: obj.time_control || obj.time_class,
    officialAccuracies: obj.accuracies,
  });
}

export async function fetchChessComGamesMultiArchive(
  username: string,
  targetCount = 150,
  requireOfficialAccuracies = false,
  onProgress?: (loaded: number, archiveUrl: string) => void,
): Promise<GameMetadata[]> {
  const user = username.trim().toLowerCase();
  if (!user) throw new Error('Enter a Chess.com username.');

  const archRes = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(user)}/games/archives`);
  if (!archRes.ok) {
    throw new Error(`Chess.com archives API returned ${archRes.status}.`);
  }
  const archData = (await archRes.json()) as { archives?: string[] };
  const archives = (archData.archives ?? []).slice().reverse();

  const collected: GameMetadata[] = [];
  for (const url of archives) {
    if (collected.length >= targetCount) break;
    onProgress?.(collected.length, url);
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = (await res.json()) as {
        games?: Array<{
          url?: string;
          pgn?: string;
          time_class?: string;
          time_control?: string;
          end_time?: number;
          rules?: string;
          accuracies?: { white?: number; black?: number };
          white?: { username?: string; rating?: number };
          black?: { username?: string; rating?: number };
        }>;
      };
      const monthGames = (data.games ?? []).slice().reverse();
      for (const g of monthGames) {
        if (!g.pgn || (g.rules && g.rules !== 'chess')) continue;
        if (requireOfficialAccuracies && g.accuracies?.white === undefined) continue;
        collected.push(
          parsePgnToGameMetadata(g.pgn, 'chesscom', {
            id: `cc-${g.url?.split('/').pop() || makeId('cc')}`,
            white: g.white?.username || 'White',
            black: g.black?.username || 'Black',
            whiteElo: g.white?.rating,
            blackElo: g.black?.rating,
            timeControl: g.time_control || g.time_class,
            url: g.url,
            officialAccuracies: g.accuracies,
            createdAt: g.end_time ? g.end_time * 1000 : Date.now(),
          }),
        );
        if (collected.length >= targetCount) break;
      }
    } catch {
      // Continue to older archive if one month fails
    }
  }
  return collected;
}

export async function fetchLichessGames(filter: LichessFilter): Promise<GameMetadata[]> {
  const user = filter.username.trim();
  if (!user) throw new Error('Enter a Lichess username.');

  const params = new URLSearchParams({
    max: String(filter.max ?? 20),
    pgnInJson: 'true',
    opening: 'true',
  });
  if (filter.perfType && filter.perfType !== 'all') {
    params.set('perfType', filter.perfType);
  }
  if (filter.rated && filter.rated !== 'all') {
    params.set('rated', filter.rated);
  }

  const res = await fetch(
    `https://lichess.org/api/games/user/${encodeURIComponent(user)}?${params.toString()}`,
    {
      headers: { Accept: 'application/x-ndjson' },
    },
  ).catch(() => {
    throw new Error(
      'Could not reach Lichess right now. Check your connection or paste the game PGN offline.',
    );
  });
  if (!res.ok) {
    throw new Error(
      `Lichess API returned ${res.status}. Check username (or Lichess may be rate-limiting) — you can also paste the PGN offline.`,
    );
  }

  const text = await res.text();
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const games: GameMetadata[] = [];
  for (const line of lines) {
    try {
      const obj = JSON.parse(line) as {
        id: string;
        pgn?: string;
        speed?: string;
        variant?: string;
        createdAt?: number;
        opening?: { eco?: string; name?: string };
        players?: {
          white?: { user?: { name?: string }; rating?: number };
          black?: { user?: { name?: string }; rating?: number };
        };
      };
      if (!obj.pgn || (obj.variant && obj.variant !== 'standard')) continue;
      games.push(
        parsePgnToGameMetadata(obj.pgn, 'lichess', {
          id: `li-${obj.id}`,
          white: obj.players?.white?.user?.name || 'White',
          black: obj.players?.black?.user?.name || 'Black',
          whiteElo: obj.players?.white?.rating,
          blackElo: obj.players?.black?.rating,
          timeControl: obj.speed,
          eco: obj.opening?.eco,
          openingName: obj.opening?.name,
          url: `https://lichess.org/${obj.id}`,
          createdAt: obj.createdAt ?? Date.now(),
        }),
      );
    } catch {
      // Skip malformed NDJSON lines
    }
  }
  return games;
}

export async function fetchLichessGameByUrl(urlOrId: string): Promise<GameMetadata> {
  const clean = urlOrId.trim();
  const match = clean.match(/(?:lichess\.org\/)?([A-Za-z0-9]{8})(?:[A-Za-z0-9]{4})?(?:[/?#]|$)/);
  const gameId = match?.[1];
  if (!gameId) {
    throw new Error('Invalid Lichess game URL or 8-character game ID.');
  }

  const res = await fetch(`https://lichess.org/game/export/${gameId}?pgnInJson=true&opening=true`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Could not fetch Lichess game ${gameId} (${res.status}).`);
  }

  const obj = (await res.json()) as {
    id: string;
    pgn?: string;
    speed?: string;
    opening?: { eco?: string; name?: string };
    players?: {
      white?: { user?: { name?: string }; rating?: number };
      black?: { user?: { name?: string }; rating?: number };
    };
  };

  if (!obj.pgn) throw new Error('Lichess game had no PGN payload.');

  return parsePgnToGameMetadata(obj.pgn, 'lichess', {
    id: `li-${obj.id}`,
    white: obj.players?.white?.user?.name || 'White',
    black: obj.players?.black?.user?.name || 'Black',
    whiteElo: obj.players?.white?.rating,
    blackElo: obj.players?.black?.rating,
    timeControl: obj.speed,
    eco: obj.opening?.eco,
    openingName: obj.opening?.name,
    url: `https://lichess.org/${obj.id}`,
  });
}

export async function fetchLatestGamesForSavedProfiles(
  profiles: LinkedProfiles,
): Promise<GameMetadata[]> {
  const all: GameMetadata[] = [];
  const now = new Date();

  if (profiles.chessComUsername.trim()) {
    try {
      const ccGames = await fetchChessComGames({
        username: profiles.chessComUsername,
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        timeClass: 'all',
      });
      all.push(...ccGames.slice(0, 10));
    } catch {
      // Try previous month if current month has 0 games
    }
  }

  if (profiles.lichessUsername.trim()) {
    try {
      const liGames = await fetchLichessGames({
        username: profiles.lichessUsername,
        max: 10,
      });
      all.push(...liGames);
    } catch {
      // Ignore single-source failure
    }
  }

  all.sort((a, b) => b.createdAt - a.createdAt);
  return all;
}
