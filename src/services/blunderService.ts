import { BlunderBankItem, GameAnalysis } from '../types/chess';
import { formatEvalLabel } from './stockfishService';
import { storageService } from './storageService';

const DAY_MS = 24 * 60 * 60 * 1000;

export const blunderService = {
  extractMistakesFromAnalysis(analysis: GameAnalysis): BlunderBankItem[] {
    const existing = storageService.getBlunderBank();
    const byId = new Map(existing.map((b) => [b.id, b]));
    const gameTitle = `${analysis.game.white} vs ${analysis.game.black}`;

    for (const m of analysis.moves) {
      if (
        m.classification !== 'blunder' &&
        m.classification !== 'mistake' &&
        m.classification !== 'miss' &&
        m.classification !== 'inaccuracy'
      ) {
        continue;
      }
      if (!m.bestMoveUci || m.bestMoveSan === m.san) continue;

      const id = `${analysis.game.id}-ply-${m.ply}`;
      if (!byId.has(id)) {
        const beforeStr = formatEvalLabel(m.evalBeforeCp, m.evalBeforeMate);
        const afterStr = formatEvalLabel(m.evalAfterCp, m.evalAfterMate);
        byId.set(id, {
          id,
          gameId: analysis.game.id,
          gameTitle,
          fenBefore: m.fenBefore,
          playedMoveSan: m.san,
          playedMoveUci: m.uci,
          bestMoveSan: m.bestMoveSan,
          bestMoveUci: m.bestMoveUci,
          classification: m.classification,
          color: m.color,
          ply: m.ply,
          coachComment: m.coachComment,
          evalDropLabel: `${beforeStr} → ${afterStr}`,
          repetitions: 0,
          intervalDays: 0,
          easeFactor: 2.5,
          nextReviewAt: Date.now(),
          solvedCount: 0,
          createdAt: Date.now(),
        });
      }
    }

    const updated = Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
    storageService.saveBlunderBank(updated);
    return updated;
  },

  /**
   * Standard SM-2 spaced repetition algorithm.
   * quality: 5 = solved first try, 3 = solved after hint, 1 = failed
   */
  recordReview(itemId: string, quality: 1 | 3 | 5): BlunderBankItem[] {
    const items = storageService.getBlunderBank();
    const now = Date.now();

    const updated = items.map((item) => {
      if (item.id !== itemId) return item;

      let { repetitions, intervalDays, easeFactor, solvedCount } = item;

      if (quality >= 3) {
        if (repetitions === 0) intervalDays = 1;
        else if (repetitions === 1) intervalDays = 6;
        else intervalDays = Math.round(intervalDays * easeFactor);
        repetitions += 1;
        if (quality === 5) solvedCount += 1;
      } else {
        repetitions = 0;
        intervalDays = 1;
      }

      easeFactor = Math.max(
        1.3,
        easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)),
      );

      return {
        ...item,
        repetitions,
        intervalDays,
        easeFactor,
        lastReviewedAt: now,
        nextReviewAt: now + intervalDays * DAY_MS,
        solvedCount,
      };
    });

    storageService.saveBlunderBank(updated);
    return updated;
  },

  removeItem(itemId: string): BlunderBankItem[] {
    const updated = storageService.getBlunderBank().filter((i) => i.id !== itemId);
    storageService.saveBlunderBank(updated);
    return updated;
  },
};
