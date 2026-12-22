import { GameMetadata } from '../types/chess';

export const DEMO_GAMES: GameMetadata[] = [
  {
    id: 'demo-opera-game',
    source: 'demo',
    white: 'Paul Morphy',
    black: 'Duke Karl / Count Isouard',
    whiteElo: 2690,
    blackElo: 1850,
    result: '1-0',
    date: '1858.11.02',
    timeControl: 'Classical',
    event: 'Paris Opera House (Offline Demo)',
    eco: 'C41',
    openingName: 'Philidor Defense',
    createdAt: 1700000001000,
    pgn: `[Event "Paris Opera House"]
[Site "Paris FRA"]
[Date "1858.11.02"]
[White "Paul Morphy"]
[Black "Duke Karl / Count Isouard"]
[Result "1-0"]
[ECO "C41"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`,
  },
  {
    id: 'demo-tactical-rapid',
    source: 'demo',
    white: 'AlexRivera98',
    black: 'ElenaK_Chess',
    whiteElo: 1580,
    blackElo: 1615,
    result: '0-1',
    date: '2026.10.14',
    timeControl: '600',
    event: 'Rapid 10+0 (Offline Demo)',
    eco: 'C50',
    openingName: 'Italian Game: Giuoco Pianissimo',
    createdAt: 1700000002000,
    pgn: `[Event "MoveGrades Demo Rapid"]
[Date "2026.10.14"]
[White "AlexRivera98"]
[Black "ElenaK_Chess"]
[WhiteElo "1580"]
[BlackElo "1615"]
[Result "0-1"]
[ECO "C50"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. d3 Nf6 5. O-O d6 6. c3 a6 7. Bb3 Ba7 8. Nbd2 O-O 9. h3 h6 10. Re1 Re8 11. Nf1 Be6 12. Ng3 d5 13. exd5 Nxd5 14. Nxe5 Nxe5 15. Rxe5 Bxf2+ 16. Kxf2 Qf6+ 17. Qf3 Qxe5 18. d4 Qd6 19. Ne4 Qd8 20. Nc5 Qh4+ 21. g3 Qxh3 22. Nxb7 Bg4 23. Qxd5 Re2+ 0-1`,
  },
  {
    id: 'demo-fried-liver',
    source: 'demo',
    white: 'TacticalClub_IN',
    black: 'BlitzKnight44',
    whiteElo: 1420,
    blackElo: 1395,
    result: '1-0',
    date: '2026.11.08',
    timeControl: '180+2',
    event: 'Blitz 3+2 (Offline Demo)',
    eco: 'C57',
    openingName: 'Italian Game: Two Knights Defense, Fried Liver Attack',
    createdAt: 1700000003000,
    pgn: `[Event "MoveGrades Demo Blitz"]
[Date "2026.11.08"]
[White "TacticalClub_IN"]
[Black "BlitzKnight44"]
[WhiteElo "1420"]
[BlackElo "1395"]
[Result "1-0"]
[ECO "C57"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nb4 9. Qe4 c6 10. a3 Na6 11. d4 Nc7 12. Qxe5+ Kf7 13. Bg5 Qd6 14. Nxd5 Nxd5 15. Bxd5+ cxd5 16. Qf5+ Kg8 17. Qf3 h6 18. Bf4 Qe6+ 19. Be5 Bd6 20. O-O-O Bxe5 21. dxe5 Qxe5 22. Rxd5 Qe6 23. Rd8+ Kh7 24. Qd3+ Qg6 25. Rxh8+ Kxh8 26. Qxg6 1-0`,
  },
];
