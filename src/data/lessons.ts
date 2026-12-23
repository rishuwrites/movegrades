export type LearnTrackId = 'fundamentals' | 'tactics' | 'openings' | 'endgames';

export interface LearnTrack {
  id: LearnTrackId;
  title: string;
  subtitle: string;
  level: 'Beginner' | 'Intermediate' | 'All Levels';
  color: string;
}

export interface LearnLesson {
  id: string;
  track: LearnTrackId;
  order: number;
  title: string;
  concept: string;
  difficulty: 'Beginner' | 'Intermediate';
  xp: number;
  fen: string;
  sideToMove: 'w' | 'b';
  instruction: string;
  hint: string;
  hintSquares: string[];
  acceptedUci: string[];
  bestSan: string;
  successNote: string;
  wrongNote: string;
}

export const LEARN_TRACKS: LearnTrack[] = [
  {
    id: 'fundamentals',
    title: 'Fundamentals',
    subtitle: 'Center control, piece activity, king safety & your first checkmates',
    level: 'Beginner',
    color: '#2ED573',
  },
  {
    id: 'tactics',
    title: 'Essential Tactics',
    subtitle: 'Forks, pins, skewers, discovered attacks & deflection patterns',
    level: 'Intermediate',
    color: '#48DBFB',
  },
  {
    id: 'openings',
    title: 'Opening Principles',
    subtitle: 'Play strong openings by following universal rules, not rote memorization',
    level: 'Beginner',
    color: '#F5C518',
  },
  {
    id: 'endgames',
    title: 'Endgame Mastery',
    subtitle: 'Opposition, passed pawns, rook cut-offs & clean checkmate technique',
    level: 'Intermediate',
    color: '#FF9F43',
  },
];

export const LEARN_LESSONS: LearnLesson[] = [
  // --- TRACK 1: FUNDAMENTALS ---
  {
    id: 'fund-01-center-pawn',
    track: 'fundamentals',
    order: 1,
    title: 'Claim the Center on Move One',
    concept: 'Center Control',
    difficulty: 'Beginner',
    xp: 25,
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    sideToMove: 'w',
    instruction:
      'Controlling the central squares (d4, d5, e4, e5) gives your pieces more room. Advance a central pawn two squares to open lines for your queen and bishop.',
    hint: 'Push the pawn in front of your king two squares forward.',
    hintSquares: ['e2', 'e4'],
    acceptedUci: ['e2e4', 'd2d4'],
    bestSan: 'e4',
    successNote:
      'Great start! Both e4 and d4 immediately stake a claim in the center and free your pieces to develop rapidly.',
    wrongNote: 'That move does not fight strongly for the center. Try advancing the e-pawn or d-pawn two squares.',
  },
  {
    id: 'fund-02-develop-knight',
    track: 'fundamentals',
    order: 2,
    title: 'Knights Toward the Center',
    concept: 'Piece Development',
    difficulty: 'Beginner',
    xp: 25,
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    sideToMove: 'w',
    instruction:
      'After 1. e4 e5, develop your kingside knight to attack Black’s central e5 pawn while preparing to castle.',
    hint: 'Develop the g1 knight to its most natural central square.',
    hintSquares: ['g1', 'f3'],
    acceptedUci: ['g1f3'],
    bestSan: 'Nf3',
    successNote:
      'Well played! Nf3 develops with tempo by attacking e5 and clears the kingside so you can castle soon.',
    wrongNote: 'Keep your knight closer to the center and put pressure on the e5 pawn.',
  },
  {
    id: 'fund-03-castle-safety',
    track: 'fundamentals',
    order: 3,
    title: 'Castle for King Safety',
    concept: 'King Safety',
    difficulty: 'Beginner',
    xp: 25,
    fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    sideToMove: 'w',
    instruction:
      'Your kingside bishop and knight are developed, and the squares between your king and rook are clear. Tuck your king into safety right now!',
    hint: 'Move the king two squares right toward the h1 rook.',
    hintSquares: ['e1', 'g1'],
    acceptedUci: ['e1g1'],
    bestSan: 'O-O',
    successNote:
      'Castling kingside puts your king behind a pawn shield and activates the rook toward the center in a single move.',
    wrongNote: 'Your king is still in the center where attacks strike hardest. Castle kingside (O-O).',
  },
  {
    id: 'fund-04-back-rank-mate',
    track: 'fundamentals',
    order: 4,
    title: 'Back-Rank Checkmate',
    concept: 'Checkmate in 1',
    difficulty: 'Beginner',
    xp: 35,
    fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
    sideToMove: 'w',
    instruction:
      'Black’s own pawns trap their king on the 8th rank with no escape square. Deliver checkmate in one move!',
    hint: 'Slide your rook all the way up to the 8th rank.',
    hintSquares: ['a1', 'a8'],
    acceptedUci: ['a1a8'],
    bestSan: 'Ra8#',
    successNote:
      'Checkmate! The rook attacks the king along the back rank while Black’s own pawns block every flight square.',
    wrongNote: 'Look at the 8th rank — can your rook deliver mate immediately?',
  },
  {
    id: 'fund-05-queen-mate',
    track: 'fundamentals',
    order: 5,
    title: 'Supported Queen Checkmate',
    concept: 'Checkmate in 1',
    difficulty: 'Beginner',
    xp: 35,
    fen: '6k1/8/6K1/8/8/8/8/4Q3 w - - 0 1',
    sideToMove: 'w',
    instruction:
      'Your king on g6 traps Black’s king against the back rank by covering f7, g7, and h7. Deliver checkmate in one move with your queen!',
    hint: 'Bring the queen up to the 8th rank to deliver checkmate.',
    hintSquares: ['e1', 'e8'],
    acceptedUci: ['e1e8'],
    bestSan: 'Qe8#',
    successNote:
      'Checkmate! Your king took away all three escape squares on the 7th rank while the queen finished the game on the 8th.',
    wrongNote: 'Look for a forcing queen move along the e-file to the 8th rank.',
  },

  // --- TRACK 2: ESSENTIAL TACTICS ---
  {
    id: 'tac-01-knight-fork',
    track: 'tactics',
    order: 1,
    title: 'The Royal Knight Fork',
    concept: 'Fork',
    difficulty: 'Beginner',
    xp: 40,
    fen: 'r3k3/8/8/1q1N4/8/8/8/4K3 w - - 0 1',
    sideToMove: 'w',
    instruction:
      'Your knight can attack the Black king, queen, and rook all at the exact same moment! Find the devastating family fork.',
    hint: 'Jump your knight to c7 with check.',
    hintSquares: ['d5', 'c7'],
    acceptedUci: ['d5c7'],
    bestSan: 'Nc7+',
    successNote:
      'Family fork! Nc7+ checks the king on e8 while simultaneously attacking both the queen on b5 and the rook on a8.',
    wrongNote: 'Look for a knight jump that delivers check while attacking Black’s queen and rook.',
  },
  {
    id: 'tac-02-pin',
    track: 'tactics',
    order: 2,
    title: 'The Absolute Pin',
    concept: 'Pin',
    difficulty: 'Beginner',
    xp: 40,
    fen: '4k3/8/4n3/8/8/8/8/4R1K1 w - - 0 1',
    sideToMove: 'w',
    instruction:
      'Black’s knight stands directly in front of the Black king along the e-file. Capture the pinned piece cleanly!',
    hint: 'Use your rook to capture right down the open e-file.',
    hintSquares: ['e1', 'e6'],
    acceptedUci: ['e1e6'],
    bestSan: 'Rxe6+',
    successNote:
      'Because the knight was pinned to the king along the e-file, it could not move away — and capturing it wins the piece with check!',
    wrongNote: 'Look straight up the e-file at the undefended pinned knight.',
  },
  {
    id: 'tac-03-skewer',
    track: 'tactics',
    order: 3,
    title: 'The Rook Skewer',
    concept: 'Skewer',
    difficulty: 'Intermediate',
    xp: 45,
    fen: '8/8/8/4k2q/8/8/8/R5K1 w - - 0 1',
    sideToMove: 'w',
    instruction:
      'A skewer forces the king to step aside, exposing the valuable queen standing behind it along the same rank. Deliver the winning check!',
    hint: 'Slide your rook to the 5th rank to check the Black king horizontally.',
    hintSquares: ['a1', 'a5'],
    acceptedUci: ['a1a5'],
    bestSan: 'Ra5+',
    successNote:
      'Textbook skewer! Black’s king must step off the 5th rank, letting your rook capture the queen on h5.',
    wrongNote: 'Line up your rook with both the Black king and queen on the 5th rank.',
  },
  {
    id: 'tac-04-discovered-check',
    track: 'tactics',
    order: 4,
    title: 'Double Check Winning a Queen',
    concept: 'Discovered Attack',
    difficulty: 'Intermediate',
    xp: 50,
    fen: '4k3/3q4/8/8/4B3/8/8/4R1K1 w - - 0 1',
    sideToMove: 'w',
    instruction:
      'Your bishop blocks your own rook’s attack on the Black king. Move the bishop to unleash a double check that also hits Black’s queen!',
    hint: 'Slide your bishop diagonally to c6 — both the rook and bishop will check e8.',
    hintSquares: ['e4', 'c6'],
    acceptedUci: ['e4c6'],
    bestSan: 'Bc6+',
    successNote:
      'Brutal double check! Black cannot capture the bishop because the rook on e1 is also checking the king — so the king must move and White wins the queen on d7.',
    wrongNote: 'Move the bishop off the e-file so your rook checks Black’s king while attacking the queen on d7.',
  },
  {
    id: 'tac-05-deflection',
    track: 'tactics',
    order: 5,
    title: 'Overload the Back Rank',
    concept: 'Deflection',
    difficulty: 'Intermediate',
    xp: 50,
    fen: '3rq1k1/5ppp/8/8/8/8/3Q1PPP/3RR1K1 w - - 0 1',
    sideToMove: 'w',
    instruction:
      'Black’s rook on d8 is trapped guarding the back rank against checkmate. Strike on the e-file or d-file to win material decisively!',
    hint: 'Capture the queen on e8 with your rook, or take the rook on d8 with check.',
    hintSquares: ['e1', 'e8'],
    acceptedUci: ['e1e8', 'd2d8'],
    bestSan: 'Rxe8+',
    successNote:
      'Crushing! After Rxe8+ Rxe8, Black loses the queen for a rook. (Qxd8 also wins by threatening mate on the back rank!)',
    wrongNote: 'Look at the overloaded defenders along the 8th rank (d8 and e8).',
  },

  // --- TRACK 3: OPENING PRINCIPLES ---
  {
    id: 'open-01-italian-dev',
    track: 'openings',
    order: 1,
    title: 'Target the Weak f7 Square',
    concept: 'Bishop Development',
    difficulty: 'Beginner',
    xp: 30,
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
    sideToMove: 'w',
    instruction:
      'Develop your light-squared bishop onto an active diagonal pointing directly at f7 — the only square initially guarded solely by Black’s king.',
    hint: 'Bring the f1 bishop to c4.',
    hintSquares: ['f1', 'c4'],
    acceptedUci: ['f1c4', 'f1b5'],
    bestSan: 'Bc4',
    successNote:
      'Excellent! Both Bc4 (aiming at f7) and Bb5 (pressuring the defender of e5) are classic developing moves that follow opening principles.',
    wrongNote: 'Develop the light-squared bishop to c4 or b5 to control key squares and prepare castling.',
  },
  {
    id: 'open-02-defend-e5',
    track: 'openings',
    order: 2,
    title: 'Defend with Development',
    concept: 'Tempo & Defense',
    difficulty: 'Beginner',
    xp: 30,
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2',
    sideToMove: 'b',
    instruction:
      'White’s knight attacks your e5 pawn. Defend it while bringing a new piece into the game rather than moving a pawn passively.',
    hint: 'Develop the b8 knight to defend e5.',
    hintSquares: ['b8', 'c6'],
    acceptedUci: ['b8c6'],
    bestSan: 'Nc6',
    successNote:
      'Textbook! Nc6 defends e5 harmoniously, controls d4, and develops your queenside knight at the same time.',
    wrongNote: 'Try defending e5 with a developing knight move instead of a passive pawn push.',
  },
  {
    id: 'open-03-punish-early-queen',
    track: 'openings',
    order: 3,
    title: 'Punish an Early Queen Raid',
    concept: 'Gain Tempo',
    difficulty: 'Beginner',
    xp: 35,
    fen: 'rnb1kbnr/pppp1ppp/8/4p2q/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 1 2',
    sideToMove: 'w',
    instruction:
      'Black brought the queen out early. Defend your e4 pawn with a developing move, preparing to chase the queen around and build a huge lead in development.',
    hint: 'Develop your b1 knight to protect e4.',
    hintSquares: ['b1', 'c3'],
    acceptedUci: ['b1c3'],
    bestSan: 'Nc3',
    successNote:
      'Solid! Nc3 guards e4 cleanly while developing a piece. Next you can bring out Nf3 or g3/Bc4 with tempo against the queen.',
    wrongNote: 'Protect the e4 pawn calmly with a developing piece move rather than weakening your kingside immediately.',
  },
  {
    id: 'open-04-claim-full-center',
    track: 'openings',
    order: 4,
    title: 'Build the Ideal Pawn Center',
    concept: 'Classical Center',
    difficulty: 'Beginner',
    xp: 30,
    fen: 'rnbqkbnr/ppp2ppp/4p3/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    sideToMove: 'w',
    instruction:
      'When your opponent plays quietly without challenging d4, grab the full pawn center with your second central pawn!',
    hint: 'Advance the d-pawn two squares to stand beside e4.',
    hintSquares: ['d2', 'd4'],
    acceptedUci: ['d2d4'],
    bestSan: 'd4',
    successNote:
      'The classical duo on e4 and d4 controls four critical squares (c5, d5, e5, f5) and opens paths for both bishops.',
    wrongNote: 'Take full space in the center by pushing d2-d4.',
  },

  // --- TRACK 4: ENDGAME MASTERY ---
  {
    id: 'end-01-opposition',
    track: 'endgames',
    order: 1,
    title: 'Take Direct Opposition',
    concept: 'King Opposition',
    difficulty: 'Intermediate',
    xp: 45,
    fen: '4k3/8/8/4P3/4K3/8/8/8 w - - 0 1',
    sideToMove: 'w',
    instruction:
      'In king-and-pawn endgames, placing your king directly in front of your pawn clears the promotion path. Step forward to lead your pawn!',
    hint: 'Advance the king directly up the d- or f-file past your pawn.',
    hintSquares: ['e4', 'd5'],
    acceptedUci: ['e4d5', 'e4f5'],
    bestSan: 'Kd5',
    successNote:
      'Leading the pawn with your king stops Black from blockading on e6 and keeps the win alive.',
    wrongNote: 'Bring your king in front of or alongside the pawn rather than drifting away.',
  },
  {
    id: 'end-02-catch-pawn',
    track: 'endgames',
    order: 2,
    title: 'Enter the Square of the Pawn',
    concept: 'Rule of the Square',
    difficulty: 'Intermediate',
    xp: 45,
    fen: '7k/8/8/7p/8/8/4K3/8 w - - 0 1',
    sideToMove: 'w',
    instruction:
      'Black’s h-pawn wants to sprint to h1. Move your king diagonally toward the pawn so you enter its "square" and catch it in time!',
    hint: 'Step diagonally toward the h-file with your king.',
    hintSquares: ['e2', 'f3'],
    acceptedUci: ['e2f3', 'e2f2'],
    bestSan: 'Kf3',
    successNote:
      'Perfect! By moving closer diagonally, your king enters the pawn’s square and will stop it before it promotes.',
    wrongNote: 'Move your king directly toward the h5 pawn to cut off its promotion run.',
  },
  {
    id: 'end-03-queen-box-mate',
    track: 'endgames',
    order: 3,
    title: 'King & Queen Checkmate in 1',
    concept: 'Basic Mate',
    difficulty: 'Beginner',
    xp: 35,
    fen: '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1',
    sideToMove: 'w',
    instruction:
      'Your king on g6 defends g7 and h7 while cutting off escape. Finish the endgame with a clean checkmate in one!',
    hint: 'Slide the queen right in front of the Black king, supported by your king.',
    hintSquares: ['f7', 'g7'],
    acceptedUci: ['f7g7', 'f7f8', 'f7e8'],
    bestSan: 'Qg7#',
    successNote:
      'Checkmate! Keeping your king opposite theirs and supporting the queen right next to the enemy king avoids stalemate.',
    wrongNote: 'Deliver checkmate cleanly without causing stalemate — check g7 or the 8th rank!',
  },
  {
    id: 'end-04-ladder-mate',
    track: 'endgames',
    order: 4,
    title: 'Rook Ladder Checkmate',
    concept: 'Two-Rook Mate',
    difficulty: 'Beginner',
    xp: 35,
    fen: '3k4/R7/1R6/8/8/8/8/6K1 w - - 0 1',
    sideToMove: 'w',
    instruction:
      'Your rook on a7 already slices off the entire 7th rank. Swing your other rook to the 8th rank to complete the ladder checkmate!',
    hint: 'Lift the b6 rook straight up to b8.',
    hintSquares: ['b6', 'b8'],
    acceptedUci: ['b6b8'],
    bestSan: 'Rb8#',
    successNote:
      'Textbook ladder mate! One rook seals off the escape rank while the second rook finishes the king on the edge.',
    wrongNote: 'Keep the a7 rook guarding the 7th rank and use the b6 rook to checkmate on the 8th.',
  },
];
