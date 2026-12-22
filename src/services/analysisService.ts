import { Chess } from 'chess.js';
import {
  AnalyzedMove,
  ClassificationCounts,
  DepthPreset,
  EngineLine,
  GameAnalysis,
  GameMetadata,
  GameSummaryStats,
  MoveClassification,
  PhaseAccuracy,
} from '../types/chess';
import { blunderService } from './blunderService';
import { brilliantService } from './brilliantService';
import { openingService } from './openingService';
import { formatEvalLabel, stockfishService } from './stockfishService';
import { storageService } from './storageService';

export const DEPTH_PRESETS: Record<DepthPreset, { depth: number; label: string; desc: string }> = {
  fast: { depth: 11, label: 'Fast (Depth 11)', desc: 'Quick tactical review in seconds' },
  deep: { depth: 15, label: 'Deep (Depth 15)', desc: 'Tournament-grade positional precision' },
  pro: { depth: 18, label: 'Pro (Depth 18)', desc: 'Grandmaster depth for critical games' },
};

const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export function cpToWhiteWinProb(cp: number, mate: number | null): number {
  if (mate !== null) {
    return mate > 0 ? 100 : 0;
  }
  const clamped = Math.max(-2000, Math.min(2000, cp));
  const raw = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
  return Math.max(0, Math.min(100, raw));
}

/**
 * MoveGrades Accuracy Expected Points model:
 * Maps Expected Points Loss (EPL in [0, 1]) to a per-move precision score in [0, 100].
 * This is MoveGrades' own heuristic formula and is not affiliated with any platform's proprietary metric.
 */
function moveAccuracyFromEpl(epl: number): number {
  const lossPct = Math.max(0, epl * 100);
  const acc = 102.0 * Math.exp(-0.082 * lossPct) - 2.0;
  return Math.max(0, Math.min(100, acc));
}

/**
 * Criticality weighting for MoveGrades Accuracy:
 * Critical/balanced positions (EP near 0.50) carry up to 1.4x weight;
 * already-decided positions (> 0.90 or < 0.10) carry 0.35x weight.
 */
function positionWeight(moverEpBefore: number): number {
  if (moverEpBefore < 0.08 || moverEpBefore > 0.92) return 0.35;
  const distFromEqual = Math.abs(moverEpBefore - 0.5);
  return Math.max(0.45, 1.4 - distFromEqual * 1.6);
}

function countMaterial(fen: string, color: 'w' | 'b'): number {
  const chess = new Chess(fen);
  let sum = 0;
  for (const row of chess.board()) {
    for (const sq of row) {
      if (sq && sq.color === color) {
        sum += PIECE_VALUES[sq.type] ?? 0;
      }
    }
  }
  return sum;
}

function totalNonKingMaterial(fen: string): number {
  return countMaterial(fen, 'w') + countMaterial(fen, 'b');
}

function emptyCounts(): ClassificationCounts {
  return {
    brilliant: 0,
    great: 0,
    best: 0,
    excellent: 0,
    good: 0,
    book: 0,
    inaccuracy: 0,
    mistake: 0,
    miss: 0,
    blunder: 0,
  };
}

function isSimpleCaptureTrade(fenBefore: string, fenAfter: string): boolean {
  return totalNonKingMaterial(fenBefore) === totalNonKingMaterial(fenAfter);
}

/**
 * Chess.com Classification V2 (Expected Points Model):
 * - Best: 0.00 EPL (top engine move)
 * - Excellent: 0.00 - 0.02 EPL
 * - Good: 0.02 - 0.05 EPL
 * - Inaccuracy: 0.05 - 0.10 EPL
 * - Mistake: 0.10 - 0.20 EPL
 * - Blunder: 0.20 - 1.00 EPL
 * Plus contextual overrides: Book, Brilliant (!!), Great (!), Miss (x).
 */
function classifyMove(params: {
  playedUci: string;
  bestMoveUci: string;
  topLines: EngineLine[];
  color: 'w' | 'b';
  fenBefore: string;
  fenAfter: string;
  moverEpBefore: number;
  moverEpAfter: number;
  epl: number;
  evalBeforeMate: number | null;
  evalAfterMate: number | null;
  isBook: boolean;
  isCheckmate: boolean;
}): MoveClassification {
  if (params.isCheckmate) return 'best';
  if (params.isBook && params.epl <= 0.06) return 'book';

  const isTopMove =
    Boolean(params.bestMoveUci) &&
    params.playedUci.toLowerCase() === params.bestMoveUci.toLowerCase();

  // Brilliant (!!): sound material sacrifice in a non-trivial position (not already +8 winning)
  const ownBefore = countMaterial(params.fenBefore, params.color);
  const ownAfter = countMaterial(params.fenAfter, params.color);
  const oppBefore = countMaterial(params.fenBefore, params.color === 'w' ? 'b' : 'w');
  const oppAfter = countMaterial(params.fenAfter, params.color === 'w' ? 'b' : 'w');
  const netSacrifice = ownBefore - ownAfter - (oppBefore - oppAfter);

  if (
    netSacrifice >= 1 &&
    params.epl <= 0.025 &&
    params.moverEpBefore < 0.90 &&
    params.moverEpAfter >= 0.42 &&
    !isSimpleCaptureTrade(params.fenBefore, params.fenAfter)
  ) {
    return 'brilliant';
  }

  // Great (!): critical turning-point or only strong move (>= 0.10 EP better than 2nd choice)
  if (isTopMove && params.topLines.length >= 2 && params.moverEpBefore < 0.90) {
    const line1 = params.topLines[0];
    const line2 = params.topLines[1];
    const ep1 = (params.color === 'w' ? cpToWhiteWinProb(line1.cp, line1.mate) : 100 - cpToWhiteWinProb(line1.cp, line1.mate)) / 100;
    const ep2 = (params.color === 'w' ? cpToWhiteWinProb(line2.cp, line2.mate) : 100 - cpToWhiteWinProb(line2.cp, line2.mate)) / 100;
    if (ep1 - ep2 >= 0.10 && ep1 >= 0.45) {
      return 'great';
    }
  }

  if (isTopMove || params.epl <= 0.002) return 'best';
  if (params.epl <= 0.02) return 'excellent';
  if (params.epl <= 0.05) return 'good';

  // Miss (x): failed to capitalize on a forced mate or decisive winning edge without losing the position
  const missedMate =
    params.evalBeforeMate !== null &&
    ((params.color === 'w' && params.evalBeforeMate > 0) ||
      (params.color === 'b' && params.evalBeforeMate < 0)) &&
    (params.evalAfterMate === null ||
      (params.color === 'w' && params.evalAfterMate <= 0) ||
      (params.color === 'b' && params.evalAfterMate >= 0));

  if (missedMate || (params.moverEpBefore >= 0.72 && params.epl >= 0.12 && params.moverEpAfter >= 0.42)) {
    return 'miss';
  }

  if (params.epl <= 0.10) return 'inaccuracy';
  if (params.epl <= 0.20) return 'mistake';
  return 'blunder';
}

function buildCoachFeedback(params: {
  classification: MoveClassification;
  san: string;
  bestMoveSan: string;
  evalBeforeCp: number;
  evalBeforeMate: number | null;
  evalAfterCp: number;
  evalAfterMate: number | null;
  color: 'w' | 'b';
  openingName?: string;
  isCheck: boolean;
  isCheckmate: boolean;
  isCapture: boolean;
  isCastle: boolean;
  topLines: EngineLine[];
}): { coachHeadline: string; coachComment: string } {
  const { classification, san, bestMoveSan, openingName, evalAfterMate, evalBeforeMate, color } =
    params;

  if (params.isCheckmate) {
    return {
      coachHeadline: `${san} is checkmate!`,
      coachComment: `Game over — ${san} delivers checkmate with clinical accuracy.`,
    };
  }
  if (classification === 'book') {
    return {
      coachHeadline: `${san} is a book move`,
      coachComment: openingName
        ? `Standard theory in the ${openingName}.`
        : `Standard opening theory.`,
    };
  }
  if (classification === 'brilliant') {
    return {
      coachHeadline: `${san} is Brilliant!!`,
      coachComment: `A daring sacrifice that seizes the initiative and breaks open the position.`,
    };
  }
  if (classification === 'great') {
    return {
      coachHeadline: `${san} is a Great move!`,
      coachComment: `This was the only strong move to stay ahead and punish the position.`,
    };
  }
  if (classification === 'best') {
    if (params.isCastle) {
      return {
        coachHeadline: `${san} is the best move`,
        coachComment: `Tucking your king to safety and connecting the rooks.`,
      };
    }
    if (params.isCheck) {
      return {
        coachHeadline: `${san} is the best move`,
        coachComment: `A sharp check that keeps maximum pressure on your opponent.`,
      };
    }
    return {
      coachHeadline: `${san} is the best move`,
      coachComment: `Matches Stockfish 19’s top engine recommendation.`,
    };
  }
  if (classification === 'excellent') {
    return {
      coachHeadline: `${san} is an excellent move`,
      coachComment: `Virtually equal to the engine’s top choice ${bestMoveSan || san}.`,
    };
  }
  if (classification === 'good') {
    return {
      coachHeadline: `${san} is a good move`,
      coachComment: `Solid and playable, though ${bestMoveSan} gave slightly more edge.`,
    };
  }

  const allowedMate =
    evalAfterMate !== null &&
    ((color === 'w' && evalAfterMate < 0) || (color === 'b' && evalAfterMate > 0));
  if (allowedMate && evalAfterMate !== null) {
    return {
      coachHeadline: `${san} allows forced mate in ${Math.abs(evalAfterMate)}`,
      coachComment: `Playing ${bestMoveSan} was critical to defend against the mating net.`,
    };
  }

  const missedMate =
    evalBeforeMate !== null &&
    ((color === 'w' && evalBeforeMate > 0) || (color === 'b' && evalBeforeMate < 0));
  if (classification === 'miss' && missedMate) {
    return {
      coachHeadline: `${san} missed a forced checkmate`,
      coachComment: `${bestMoveSan} started a forced mate sequence!`,
    };
  }

  const continuation = params.topLines[0]?.pvSan.slice(0, 3).join(' ');
  const beforeStr = formatEvalLabel(params.evalBeforeCp, params.evalBeforeMate);
  const afterStr = formatEvalLabel(params.evalAfterCp, params.evalAfterMate);

  if (classification === 'inaccuracy') {
    return {
      coachHeadline: `${san} is an inaccuracy`,
      coachComment: `Evaluation shifts (${beforeStr} → ${afterStr}). ${bestMoveSan} kept tighter control.`,
    };
  }
  if (classification === 'mistake') {
    return {
      coachHeadline: `${san} is a mistake`,
      coachComment: `Gives away momentum (${beforeStr} → ${afterStr}). Better was ${bestMoveSan}${continuation ? ` (${continuation})` : ''}.`,
    };
  }
  if (classification === 'miss') {
    return {
      coachHeadline: `${san} is a miss`,
      coachComment: `You had a winning opportunity with ${bestMoveSan}${continuation ? ` (${continuation})` : ''}.`,
    };
  }
  return {
    coachHeadline: `${san} is a blunder`,
    coachComment: `Drastically swings the game (${beforeStr} → ${afterStr}). ${bestMoveSan} was needed here.`,
  };
}

function estimateGameRating(accuracy: number, baseElo?: number): number {
  const perf = Math.round(600 + Math.pow(Math.max(15, accuracy) / 100, 1.6) * 2050);
  if (baseElo && baseElo > 400) {
    return Math.max(400, Math.min(3100, Math.round(perf * 0.55 + baseElo * 0.45)));
  }
  return Math.max(400, Math.min(2950, perf));
}

function computeMoveGradesAccuracy(entries: { acc: number; weight: number; isBook: boolean }[]): number {
  const nonBook = entries.filter((e) => !e.isBook);
  const pool = nonBook.length > 0 ? nonBook : entries;
  if (pool.length === 0) return 85;

  let wSum = 0;
  let weightedAcc = 0;
  let weightedP = 0;
  const p = 0.35; // Sub-linear power mean penalizes large blunders more strongly than a flat average

  for (const item of pool) {
    const safeAcc = Math.max(2, item.acc);
    wSum += item.weight;
    weightedAcc += item.acc * item.weight;
    weightedP += Math.pow(safeAcc, p) * item.weight;
  }
  const mean = weightedAcc / wSum;
  const pMean = Math.pow(weightedP / wSum, 1 / p);
  const blended = 0.62 * mean + 0.38 * pMean;
  return Number(Math.max(0, Math.min(100, blended)).toFixed(1));
}

function avgOrNull(arr: number[]): number | null {
  if (arr.length === 0) return null;
  return Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1));
}

export interface AnalysisProgress {
  completedPlies: number;
  totalPlies: number;
  currentMoveSan: string;
}

export async function analyzeGameWithStockfish(
  game: GameMetadata,
  depth: number,
  onProgress?: (p: AnalysisProgress) => void,
  signal?: AbortSignal,
): Promise<GameAnalysis> {
  const loader = new Chess();
  if (game.pgn.trim()) {
    loader.loadPgn(game.pgn);
  } else if (game.initialFen) {
    loader.load(game.initialFen);
  }

  const history = loader.history({ verbose: true });
  const replay = new Chess(game.initialFen || undefined);
  const totalPlies = history.length;

  const analyzedMoves: AnalyzedMove[] = [];
  let lastOpeningEco = game.eco || '';
  let lastOpeningName = game.openingName || '';

  let currentEval = await stockfishService.analyzePosition(replay.fen(), depth, 3);
  let prevLine = currentEval.lines[0] ?? {
    multipv: 1,
    pvUci: [],
    pvSan: [],
    cp: 20,
    mate: null,
    depth,
  };
  let prevBestUci = currentEval.bestMoveUci;

  for (let i = 0; i < totalPlies; i++) {
    if (signal?.aborted) {
      throw new Error('Analysis cancelled');
    }

    const histMove = history[i];
    const fenBefore = replay.fen();
    const moveObj = replay.move({
      from: histMove.from,
      to: histMove.to,
      promotion: histMove.promotion,
    });
    const fenAfter = replay.fen();

    const ply = i + 1;
    const moveNumber = Math.floor(i / 2) + 1;
    const uci = `${moveObj.from}${moveObj.to}${moveObj.promotion || ''}`;

    const matchedOpening = openingService.matchFen(fenAfter);
    if (matchedOpening) {
      lastOpeningEco = matchedOpening.eco;
      lastOpeningName = matchedOpening.name;
    }

    const nextEval = await stockfishService.analyzePosition(fenAfter, depth, 3);
    const nextLine = nextEval.lines[0] ?? {
      multipv: 1,
      pvUci: [],
      pvSan: [],
      cp: prevLine.cp,
      mate: prevLine.mate,
      depth,
    };

    const wpBefore = cpToWhiteWinProb(prevLine.cp, prevLine.mate);
    const wpAfter = cpToWhiteWinProb(nextLine.cp, nextLine.mate);
    const moverEpBefore = (moveObj.color === 'w' ? wpBefore : 100 - wpBefore) / 100;
    const moverEpAfter = (moveObj.color === 'w' ? wpAfter : 100 - wpAfter) / 100;
    const epl = Math.max(0, moverEpBefore - moverEpAfter);
    const moverWinProbLoss = epl * 100;

    const bestMoveSan = prevLine.pvSan[0] || prevBestUci || moveObj.san;

    const classification = classifyMove({
      playedUci: uci,
      bestMoveUci: prevBestUci,
      topLines: currentEval.lines,
      color: moveObj.color,
      fenBefore,
      fenAfter,
      moverEpBefore,
      moverEpAfter,
      epl,
      evalBeforeMate: prevLine.mate,
      evalAfterMate: nextLine.mate,
      isBook: Boolean(matchedOpening) && ply <= 16,
      isCheckmate: replay.isCheckmate(),
    });

    const { coachHeadline, coachComment } = buildCoachFeedback({
      classification,
      san: moveObj.san,
      bestMoveSan,
      evalBeforeCp: prevLine.cp,
      evalBeforeMate: prevLine.mate,
      evalAfterCp: nextLine.cp,
      evalAfterMate: nextLine.mate,
      color: moveObj.color,
      openingName: matchedOpening?.name || lastOpeningName,
      isCheck: moveObj.san.includes('+') || moveObj.san.includes('#'),
      isCheckmate: replay.isCheckmate(),
      isCapture: Boolean(moveObj.captured),
      isCastle: moveObj.flags.includes('k') || moveObj.flags.includes('q'),
      topLines: currentEval.lines,
    });

    analyzedMoves.push({
      ply,
      moveNumber,
      color: moveObj.color,
      san: moveObj.san,
      uci,
      from: moveObj.from,
      to: moveObj.to,
      promotion: moveObj.promotion,
      fenBefore,
      fenAfter,
      evalBeforeCp: prevLine.cp,
      evalBeforeMate: prevLine.mate,
      evalAfterCp: nextLine.cp,
      evalAfterMate: nextLine.mate,
      winProbBefore: wpBefore,
      winProbAfter: wpAfter,
      moverWinProbLoss,
      expectedPointsBefore: moverEpBefore,
      expectedPointsAfter: moverEpAfter,
      expectedPointsLoss: epl,
      classification,
      bestMoveUci: prevBestUci,
      bestMoveSan,
      topLines: currentEval.lines,
      coachHeadline,
      coachComment,
      openingName: matchedOpening?.name,
      eco: matchedOpening?.eco,
      isCapture: Boolean(moveObj.captured),
      isCheck: moveObj.san.includes('+') || moveObj.san.includes('#'),
      isCastle: moveObj.flags.includes('k') || moveObj.flags.includes('q'),
      isPromotion: Boolean(moveObj.promotion),
    });

    onProgress?.({
      completedPlies: ply,
      totalPlies,
      currentMoveSan: moveObj.san,
    });

    currentEval = nextEval;
    prevLine = nextLine;
    prevBestUci = nextEval.bestMoveUci;
  }

  const summary = summarizeAnalysis(analyzedMoves, game);
  const enrichedGame: GameMetadata = {
    ...game,
    eco: lastOpeningEco || game.eco,
    openingName: lastOpeningName || game.openingName,
  };

  const fullAnalysis: GameAnalysis = {
    game: enrichedGame,
    depth,
    analyzedAt: Date.now(),
    moves: analyzedMoves,
    summary,
  };

  await storageService.saveAnalysis(fullAnalysis);
  blunderService.extractMistakesFromAnalysis(fullAnalysis);
  brilliantService.extractBrilliantsFromAnalysis(fullAnalysis);

  return fullAnalysis;
}

export interface BenchmarkGameResult {
  game: GameMetadata;
  plies: number;
  mgWhite: number;
  mgBlack: number;
  ccWhite: number | null;
  ccBlack: number | null;
  diffWhite: number | null;
  diffBlack: number | null;
}

/**
 * Fast MoveGrades Accuracy benchmark pass (MultiPV=1, configurable depth) for comparing
 * 100-200 public games against publicly reported game `accuracies`.
 */
export async function quickAccuracyBenchmarkGame(
  game: GameMetadata,
  depth = 8,
  signal?: AbortSignal,
): Promise<BenchmarkGameResult> {
  const loader = new Chess();
  if (game.pgn.trim()) {
    loader.loadPgn(game.pgn);
  } else if (game.initialFen) {
    loader.load(game.initialFen);
  }
  const history = loader.history({ verbose: true });
  const replay = new Chess(game.initialFen || undefined);

  let prevEval = await stockfishService.analyzePosition(replay.fen(), depth, 1);
  let prevLine = prevEval.lines[0] ?? {
    multipv: 1,
    pvUci: [],
    pvSan: [],
    cp: 20,
    mate: null,
    depth,
  };

  const whiteEntries: { acc: number; weight: number; isBook: boolean }[] = [];
  const blackEntries: { acc: number; weight: number; isBook: boolean }[] = [];

  for (let i = 0; i < history.length; i++) {
    if (signal?.aborted) throw new Error('Benchmark cancelled');
    const histMove = history[i];
    const moveObj = replay.move({
      from: histMove.from,
      to: histMove.to,
      promotion: histMove.promotion,
    });
    const fenAfter = replay.fen();
    const ply = i + 1;
    const isBook = ply <= 14 && Boolean(openingService.matchFen(fenAfter));

    const nextEval = await stockfishService.analyzePosition(fenAfter, depth, 1);
    const nextLine = nextEval.lines[0] ?? prevLine;

    const wpBefore = cpToWhiteWinProb(prevLine.cp, prevLine.mate);
    const wpAfter = cpToWhiteWinProb(nextLine.cp, nextLine.mate);
    const epBefore = (moveObj.color === 'w' ? wpBefore : 100 - wpBefore) / 100;
    const epAfter = (moveObj.color === 'w' ? wpAfter : 100 - wpAfter) / 100;
    const epl = Math.max(0, epBefore - epAfter);

    const acc = isBook ? 100 : moveAccuracyFromEpl(epl);
    const weight = positionWeight(epBefore);

    if (moveObj.color === 'w') whiteEntries.push({ acc, weight, isBook });
    else blackEntries.push({ acc, weight, isBook });

    prevEval = nextEval;
    prevLine = nextLine;
  }

  const mgWhite = computeMoveGradesAccuracy(whiteEntries);
  const mgBlack = computeMoveGradesAccuracy(blackEntries);
  const ccWhite = game.officialAccuracies?.white ?? null;
  const ccBlack = game.officialAccuracies?.black ?? null;

  return {
    game,
    plies: history.length,
    mgWhite,
    mgBlack,
    ccWhite,
    ccBlack,
    diffWhite: ccWhite !== null ? Number((mgWhite - ccWhite).toFixed(1)) : null,
    diffBlack: ccBlack !== null ? Number((mgBlack - ccBlack).toFixed(1)) : null,
  };
}

function summarizeAnalysis(moves: AnalyzedMove[], game: GameMetadata): GameSummaryStats {
  const whiteEntries: { acc: number; weight: number; isBook: boolean }[] = [];
  const blackEntries: { acc: number; weight: number; isBook: boolean }[] = [];

  const whitePhases: { opening: number[]; middlegame: number[]; endgame: number[] } = {
    opening: [],
    middlegame: [],
    endgame: [],
  };
  const blackPhases: { opening: number[]; middlegame: number[]; endgame: number[] } = {
    opening: [],
    middlegame: [],
    endgame: [],
  };
  const whiteCounts = emptyCounts();
  const blackCounts = emptyCounts();

  let maxSwing = -1;
  let turningPointPly: number | null = null;

  for (const m of moves) {
    const isBook = m.classification === 'book';
    const acc = isBook ? 100 : moveAccuracyFromEpl(m.expectedPointsLoss);
    const weight = positionWeight(m.expectedPointsBefore);
    const mat = totalNonKingMaterial(m.fenBefore);
    const phase: keyof PhaseAccuracy =
      m.ply <= 14 ? 'opening' : mat <= 26 ? 'endgame' : 'middlegame';

    if (m.color === 'w') {
      whiteEntries.push({ acc, weight, isBook });
      whitePhases[phase].push(acc);
      whiteCounts[m.classification] += 1;
    } else {
      blackEntries.push({ acc, weight, isBook });
      blackPhases[phase].push(acc);
      blackCounts[m.classification] += 1;
    }

    const swing = Math.abs(m.winProbAfter - m.winProbBefore);
    if (swing > maxSwing) {
      maxSwing = swing;
      turningPointPly = m.ply;
    }
  }

  const whiteAccuracy = computeMoveGradesAccuracy(whiteEntries);
  const blackAccuracy = computeMoveGradesAccuracy(blackEntries);

  return {
    whiteAccuracy,
    blackAccuracy,
    whiteEstimatedElo: estimateGameRating(whiteAccuracy, game.whiteElo),
    blackEstimatedElo: estimateGameRating(blackAccuracy, game.blackElo),
    whitePhases: {
      opening: avgOrNull(whitePhases.opening),
      middlegame: avgOrNull(whitePhases.middlegame),
      endgame: avgOrNull(whitePhases.endgame),
    },
    blackPhases: {
      opening: avgOrNull(blackPhases.opening),
      middlegame: avgOrNull(blackPhases.middlegame),
      endgame: avgOrNull(blackPhases.endgame),
    },
    whiteCounts,
    blackCounts,
    turningPointPly,
  };
}
